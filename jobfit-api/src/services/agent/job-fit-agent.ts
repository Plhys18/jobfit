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

export interface AgentRunParams {
  userId: string;
  jobDescription: string;
  resumeText: string;
  jobId?: string;
  resumeId?: string;
  provider: ProviderName;
}

export interface CoverLetterParams extends AgentRunParams {
  company: string;
  jobTitle: string;
  tone?: string;
}

// Parse JSON from LLM response (handles markdown code blocks)
function parseJSON(text: string): unknown {
  // Strip markdown code fences if present
  const cleaned = text.replace(/^```(?:json)?\s*\n?/gm, '').replace(/\n?```\s*$/gm, '').trim();
  return JSON.parse(cleaned);
}

async function storeAnalysis(
  userId: string,
  jobId: string | undefined,
  resumeId: string | undefined,
  analysisType: string,
  provider: string,
  model: string,
  result: unknown,
  inputTokens: number,
  outputTokens: number
) {
  const cost = estimateCost(model, inputTokens, outputTokens);

  const { data } = await supabaseAdmin
    .from('ai_analyses')
    .insert({
      user_id: userId,
      job_id: jobId || null,
      analysis_type: analysisType,
      llm_provider: provider,
      llm_model: model,
      reasoning_steps: (result as Record<string, unknown>).reasoning_steps || [],
      output_full: result,
      output_summary: (result as Record<string, unknown>).summary || '',
      input_resume_id: resumeId || null,
      tokens_used: inputTokens + outputTokens,
      cost_estimate: cost,
    })
    .select('id')
    .single();

  return data?.id;
}

export async function runFitAnalysis(params: AgentRunParams) {
  const llm = LLMProviderFactory.create(params.provider);

  const completion = await llm.complete({
    systemPrompt: SYSTEM_PROMPT_FIT_ANALYSIS,
    userPrompt: buildFitAnalysisPrompt(params.jobDescription, params.resumeText),
    temperature: 0.2,
    maxTokens: 4096,
    responseFormat: 'json',
  });

  const result = parseJSON(completion.content);

  const analysisId = await storeAnalysis(
    params.userId,
    params.jobId,
    params.resumeId,
    'fit_analysis',
    params.provider,
    completion.model,
    result,
    completion.inputTokens,
    completion.outputTokens
  );

  // Update job fit_score if we have a jobId
  if (params.jobId && (result as Record<string, unknown>).fit_score != null) {
    await supabaseAdmin
      .from('jobs')
      .update({ fit_score: (result as Record<string, number>).fit_score })
      .eq('id', params.jobId);
  }

  return {
    analysis_id: analysisId,
    ...(result as object),
    tokens: { input: completion.inputTokens, output: completion.outputTokens },
    cost: estimateCost(completion.model, completion.inputTokens, completion.outputTokens),
  };
}

export async function runResumeTailoring(params: AgentRunParams) {
  const llm = LLMProviderFactory.create(params.provider);

  const completion = await llm.complete({
    systemPrompt: SYSTEM_PROMPT_RESUME_TAILOR,
    userPrompt: buildTailorPrompt(params.jobDescription, params.resumeText),
    temperature: 0.3,
    maxTokens: 6000,
    responseFormat: 'json',
  });

  const result = parseJSON(completion.content);

  // Add unique IDs to suggestions if missing
  const suggestions = ((result as Record<string, unknown[]>).suggestions || []).map(
    (s: unknown) => ({
      ...(s as object),
      id: (s as Record<string, string>).id || uuidv4(),
      accepted: null,
    })
  );

  const analysisId = await storeAnalysis(
    params.userId,
    params.jobId,
    params.resumeId,
    'resume_tailoring',
    params.provider,
    completion.model,
    result,
    completion.inputTokens,
    completion.outputTokens
  );

  return {
    analysis_id: analysisId,
    suggestions,
    reasoning_steps: (result as Record<string, unknown>).reasoning_steps || [],
    tailored_resume_preview: (result as Record<string, unknown>).tailored_resume_preview || '',
    tokens: { input: completion.inputTokens, output: completion.outputTokens },
    cost: estimateCost(completion.model, completion.inputTokens, completion.outputTokens),
  };
}

export async function runCoverLetterGeneration(params: CoverLetterParams) {
  const llm = LLMProviderFactory.create(params.provider);

  const completion = await llm.complete({
    systemPrompt: SYSTEM_PROMPT_COVER_LETTER,
    userPrompt: buildCoverLetterPrompt(
      params.jobDescription,
      params.resumeText,
      params.company,
      params.jobTitle,
      params.tone
    ),
    temperature: 0.5,
    maxTokens: 4096,
    responseFormat: 'json',
  });

  const result = parseJSON(completion.content) as Record<string, unknown>;

  const analysisId = await storeAnalysis(
    params.userId,
    params.jobId,
    params.resumeId,
    'cover_letter',
    params.provider,
    completion.model,
    result,
    completion.inputTokens,
    completion.outputTokens
  );

  // Store cover letter
  const { data: coverLetter } = await supabaseAdmin
    .from('cover_letters')
    .insert({
      user_id: params.userId,
      analysis_id: analysisId,
      job_title: params.jobTitle,
      company: params.company,
      cover_letter_md: result.cover_letter_md as string,
    })
    .select('id')
    .single();

  return {
    cover_letter_id: coverLetter?.id,
    analysis_id: analysisId,
    cover_letter_md: result.cover_letter_md,
    key_talking_points: result.key_talking_points || [],
    reasoning_steps: result.reasoning_steps || [],
    tokens: { input: completion.inputTokens, output: completion.outputTokens },
    cost: estimateCost(completion.model, completion.inputTokens, completion.outputTokens),
  };
}
