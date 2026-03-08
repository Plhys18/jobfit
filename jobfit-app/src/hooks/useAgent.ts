import { useCallback } from 'react';
import { useAgentStore } from '../store/agent';
import { supabase } from '../services/api/client';
import type { FitAnalysisResult, TailoringResult, CoverLetterResult, AgentStep } from '../types';

interface AnalyzeParams {
  jobDescription: string;
  resumeText?: string;
  resumeId?: string;
  jobId?: string;
  company?: string;
  jobTitle?: string;
  tone?: string;
}

export function useAgent() {
  const {
    phase,
    steps,
    fitResult,
    tailoringResult,
    coverLetterResult,
    selectedProvider,
    error,
    setPhase,
    addStep,
    updateStep,
    setFitResult,
    setTailoringResult,
    setCoverLetterResult,
    setError,
    reset,
  } = useAgentStore();

  const runAnalysis = useCallback(
    async (params: AnalyzeParams) => {
      reset();
      setPhase('analyzing');

      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        if (!token) {
          setError('Not authenticated');
          return;
        }

        const response = await fetch('/api/ai/analyze-stream', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            job_description: params.jobDescription,
            resume_text: params.resumeText,
            resume_id: params.resumeId,
            job_id: params.jobId,
            company: params.company,
            job_title: params.jobTitle,
            tone: params.tone,
            provider: selectedProvider,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          setError(errorData.error || 'Analysis failed');
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) {
          setError('No response stream');
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          let eventType = '';
          for (const line of lines) {
            if (line.startsWith('event: ')) {
              eventType = line.substring(7).trim();
            } else if (line.startsWith('data: ') && eventType) {
              try {
                const data = JSON.parse(line.substring(6));
                handleSSEEvent(eventType, data);
              } catch {
                // Skip malformed JSON
              }
              eventType = '';
            }
          }
        }

        setPhase('complete');
      } catch (err) {
        setError((err as Error).message);
      }
    },
    [selectedProvider, reset, setPhase, setError]
  );

  function handleSSEEvent(event: string, data: unknown) {
    switch (event) {
      case 'step': {
        const step = data as AgentStep;
        const existing = useAgentStore.getState().steps.find((s) => s.id === step.id);
        if (existing) {
          updateStep(step.id, step);
        } else {
          addStep(step);
        }
        break;
      }
      case 'fit_result':
        setFitResult(data as FitAnalysisResult);
        break;
      case 'tailor_result':
        setTailoringResult(data as TailoringResult);
        break;
      case 'cover_letter_result':
        setCoverLetterResult(data as CoverLetterResult);
        break;
      case 'error':
        setError((data as { message: string }).message);
        break;
      case 'complete':
        // Total cost info available in data
        break;
    }
  }

  return {
    runAnalysis,
    phase,
    steps,
    fitResult,
    tailoringResult,
    coverLetterResult,
    selectedProvider,
    error,
    reset,
  };
}
