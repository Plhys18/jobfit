import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { LLMProviderFactory } from '../llm/factory.js';
import { estimateCost, type ProviderName } from '../llm/types.js';
import { supabaseAdmin } from '../../middleware/auth.js';
import {
  SYSTEM_PROMPT_FIT_ANALYSIS,
  SYSTEM_PROMPT_RESUME_TAILOR,
  SYSTEM_PROMPT_COVER_LETTER,
  buildFitAnalysisPrompt,
  buildTailorPrompt,
  buildCoverLetterPrompt,
} from './prompts.js';

interface StreamParams {
  userId: string;
  jobDescription: string;
  resumeText: string;
  jobId?: string;
  resumeId?: string;
  provider: ProviderName;
  company?: string;
  jobTitle?: string;
  tone?: string;
}

function sendSSE(res: Response, event: string, data: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function parseJSON(text: string): unknown {
  const cleaned = text.replace(/^```(?:json)?\s*\n?/gm, '').replace(/\n?```\s*$/gm, '').trim();
  return JSON.parse(cleaned);
}

export async function streamFullAnalysis(res: Response, params: StreamParams) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  const llm = LLMProviderFactory.create(params.provider);
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  try {
    // ── Step 1: Fit Analysis ──
    const fitStepId = uuidv4();
    sendSSE(res, 'step', {
      id: fitStepId,
      step_number: 1,
      phase: 'FIT_ANALYSIS',
      action: 'analyze_fit',
      description: 'Analyzing job fit against your resume...',
      status: 'running',
    });

    const fitCompletion = await llm.complete({
      systemPrompt: SYSTEM_PROMPT_FIT_ANALYSIS,
      userPrompt: buildFitAnalysisPrompt(params.jobDescription, params.resumeText),
      temperature: 0.2,
      maxTokens: 4096,
      responseFormat: 'json',
    });

    totalInputTokens += fitCompletion.inputTokens;
    totalOutputTokens += fitCompletion.outputTokens;

    const fitResult = parseJSON(fitCompletion.content) as Record<string, unknown>;

    sendSSE(res, 'step', {
      id: fitStepId,
      step_number: 1,
      phase: 'FIT_ANALYSIS',
      action: 'analyze_fit',
      description: 'Analyzing job fit against your resume...',
      status: 'complete',
      reasoning: fitResult.summary,
      duration_ms: 0,
    });

    sendSSE(res, 'fit_result', fitResult);

    // Store fit analysis
    const { data: fitAnalysis } = await supabaseAdmin
      .from('ai_analyses')
      .insert({
        user_id: params.userId,
        job_id: params.jobId || null,
        analysis_type: 'fit_analysis',
        llm_provider: params.provider,
        llm_model: fitCompletion.model,
        reasoning_steps: fitResult.reasoning_steps || [],
        output_full: fitResult,
        output_summary: fitResult.summary as string,
        input_resume_id: params.resumeId || null,
        tokens_used: fitCompletion.inputTokens + fitCompletion.outputTokens,
        cost_estimate: estimateCost(fitCompletion.model, fitCompletion.inputTokens, fitCompletion.outputTokens),
      })
      .select('id')
      .single();

    // Update job fit_score
    if (params.jobId && fitResult.fit_score != null) {
      await supabaseAdmin
        .from('jobs')
        .update({ fit_score: fitResult.fit_score as number })
        .eq('id', params.jobId);
    }

    // ── Step 2: Resume Tailoring ──
    const tailorStepId = uuidv4();
    sendSSE(res, 'step', {
      id: tailorStepId,
      step_number: 2,
      phase: 'RESUME_TAILORING',
      action: 'tailor_resume',
      description: 'Generating resume tailoring suggestions...',
      status: 'running',
    });

    const tailorCompletion = await llm.complete({
      systemPrompt: SYSTEM_PROMPT_RESUME_TAILOR,
      userPrompt: buildTailorPrompt(params.jobDescription, params.resumeText),
      temperature: 0.3,
      maxTokens: 6000,
      responseFormat: 'json',
    });

    totalInputTokens += tailorCompletion.inputTokens;
    totalOutputTokens += tailorCompletion.outputTokens;

    const tailorResult = parseJSON(tailorCompletion.content) as Record<string, unknown>;

    // Add IDs to suggestions
    const suggestions = ((tailorResult.suggestions || []) as Record<string, unknown>[]).map(
      (s) => ({ ...s, id: (s.id as string) || uuidv4(), accepted: null })
    );

    sendSSE(res, 'step', {
      id: tailorStepId,
      step_number: 2,
      phase: 'RESUME_TAILORING',
      action: 'tailor_resume',
      description: 'Generating resume tailoring suggestions...',
      status: 'complete',
      reasoning: `Generated ${suggestions.length} tailoring suggestions`,
    });

    sendSSE(res, 'tailor_result', { ...tailorResult, suggestions });

    // ── Step 3: Cover Letter ──
    const company = params.company || 'the company';
    const jobTitle = params.jobTitle || 'the position';

    const coverStepId = uuidv4();
    sendSSE(res, 'step', {
      id: coverStepId,
      step_number: 3,
      phase: 'COVER_LETTER',
      action: 'generate_cover_letter',
      description: `Drafting cover letter for ${company}...`,
      status: 'running',
    });

    const coverCompletion = await llm.complete({
      systemPrompt: SYSTEM_PROMPT_COVER_LETTER,
      userPrompt: buildCoverLetterPrompt(
        params.jobDescription,
        params.resumeText,
        company,
        jobTitle,
        params.tone || 'professional'
      ),
      temperature: 0.5,
      maxTokens: 4096,
      responseFormat: 'json',
    });

    totalInputTokens += coverCompletion.inputTokens;
    totalOutputTokens += coverCompletion.outputTokens;

    const coverResult = parseJSON(coverCompletion.content) as Record<string, unknown>;

    // Store cover letter
    const { data: coverLetter } = await supabaseAdmin
      .from('cover_letters')
      .insert({
        user_id: params.userId,
        analysis_id: fitAnalysis?.id || null,
        job_title: jobTitle,
        company: company,
        cover_letter_md: coverResult.cover_letter_md as string,
      })
      .select('id')
      .single();

    sendSSE(res, 'step', {
      id: coverStepId,
      step_number: 3,
      phase: 'COVER_LETTER',
      action: 'generate_cover_letter',
      description: `Drafting cover letter for ${company}...`,
      status: 'complete',
      reasoning: 'Cover letter generated successfully',
    });

    sendSSE(res, 'cover_letter_result', {
      ...coverResult,
      cover_letter_id: coverLetter?.id,
    });

    // ── Done ──
    const totalCost = estimateCost(fitCompletion.model, totalInputTokens, totalOutputTokens);
    sendSSE(res, 'complete', {
      total_tokens: { input: totalInputTokens, output: totalOutputTokens },
      total_cost: totalCost,
      analysis_id: fitAnalysis?.id,
    });
  } catch (err) {
    sendSSE(res, 'error', {
      message: (err as Error).message,
      step: 'unknown',
    });
  } finally {
    res.end();
  }
}
