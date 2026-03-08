import { useState } from 'react';
import { BrainCircuit, Sparkles, FileText, Copy, Check } from 'lucide-react';
import { useAgent } from '../hooks/useAgent';
import { useAgentStore } from '../store/agent';
import { AgentReasoningDisplay } from '../components/agent/AgentReasoningDisplay';
import { FitScoreBadge } from '../components/agent/FitScoreBadge';
import type { LLMProvider } from '../types';

export function AITailor() {
  const [jobText, setJobText] = useState('');
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [copiedCover, setCopiedCover] = useState(false);
  const { setProvider } = useAgentStore();

  const {
    runAnalysis,
    phase,
    steps,
    fitResult,
    tailoringResult,
    coverLetterResult,
    selectedProvider,
    error,
  } = useAgent();

  const handleAnalyze = async () => {
    if (!jobText.trim()) return;
    await runAnalysis({
      jobDescription: jobText,
      company: company || undefined,
      jobTitle: jobTitle || undefined,
    });
  };

  const copyCoverLetter = () => {
    if (coverLetterResult?.cover_letter_md) {
      navigator.clipboard.writeText(coverLetterResult.cover_letter_md);
      setCopiedCover(true);
      setTimeout(() => setCopiedCover(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">AI Tailor</h1>
        <p className="text-gray-500 mt-1">
          Paste a job listing — the AI agent will analyze fit, suggest resume tweaks, and draft a
          cover letter
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Input */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Description
            </label>
            <textarea
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              placeholder="Paste the full job listing here..."
              rows={12}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
            />
            <p className="text-xs text-gray-400 mt-1">
              {jobText.length > 0
                ? `${jobText.length} characters`
                : 'Tip: Include the full job description for best results'}
            </p>
          </div>

          {/* Company + Title */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Company</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Google"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Job Title</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Senior Engineer"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* LLM Provider Selection */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <label className="block text-sm font-medium text-gray-700 mb-3">AI Provider</label>
            <div className="flex gap-3">
              {(['groq', 'claude', 'openai'] as LLMProvider[]).map((provider) => (
                <button
                  key={provider}
                  onClick={() => setProvider(provider)}
                  className={`flex-1 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    selectedProvider === provider
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {provider === 'claude' ? 'Claude' : provider === 'groq' ? 'Groq' : 'OpenAI'}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={!jobText.trim() || phase === 'analyzing'}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Sparkles size={18} />
            {phase === 'analyzing' ? 'Analyzing...' : 'Analyze & Tailor'}
          </button>
        </div>

        {/* Right: Output */}
        <div className="space-y-4">
          {steps.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <AgentReasoningDisplay steps={steps} />
            </div>
          )}

          {fitResult && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
                Fit Analysis
              </h3>
              <div className="flex items-start gap-6">
                <FitScoreBadge
                  score={fitResult.fit_score}
                  classification={fitResult.classification}
                />
                <div className="flex-1 space-y-3">
                  <p className="text-sm text-gray-700">{fitResult.summary}</p>

                  {fitResult.matched_skills?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-1">Matched Skills</p>
                      <div className="flex flex-wrap gap-1.5">
                        {fitResult.matched_skills.map((skill) => (
                          <span
                            key={skill}
                            className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {fitResult.missing_skills?.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-gray-500 mb-1">Gaps to Address</p>
                      <div className="flex flex-wrap gap-1.5">
                        {fitResult.missing_skills.map((s) => (
                          <span
                            key={s.skill}
                            className={`text-xs px-2 py-0.5 rounded-full ${
                              s.importance === 'high'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {s.skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tailoringResult && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
                Resume Tailoring Suggestions
              </h3>
              <div className="space-y-3">
                {tailoringResult.suggestions.map((suggestion) => (
                  <div key={suggestion.id} className="border border-gray-100 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded">
                        {suggestion.type.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-gray-400">
                        {Math.round(suggestion.confidence * 100)}% confidence
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 line-through mb-1">
                      {suggestion.original_text}
                    </p>
                    <p className="text-sm text-gray-900 font-medium">{suggestion.suggested_text}</p>
                    <p className="text-xs text-gray-500 mt-2 italic">{suggestion.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {coverLetterResult && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-gray-400" />
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                    Generated Cover Letter
                  </h3>
                </div>
                <button
                  onClick={copyCoverLetter}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded border border-gray-200 hover:border-gray-300 transition-colors"
                >
                  {copiedCover ? <Check size={12} /> : <Copy size={12} />}
                  {copiedCover ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-800 whitespace-pre-wrap font-serif leading-relaxed">
                {coverLetterResult.cover_letter_md}
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-red-700 text-sm">
              {error}
            </div>
          )}

          {phase === 'idle' && steps.length === 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
              <BrainCircuit className="mx-auto text-gray-300 mb-4" size={48} />
              <p className="text-gray-500 font-medium">Paste a job listing to get started</p>
              <p className="text-sm text-gray-400 mt-1">
                The AI agent will analyze the role, match your resume, and generate tailored assets
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
