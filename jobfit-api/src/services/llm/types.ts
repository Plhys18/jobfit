// ── LLM Provider Abstraction Types ──

export type ProviderName = 'claude' | 'openai' | 'groq';

export interface CompletionParams {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json';
}

export interface CompletionResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
  model: string;
}

export interface StreamChunk {
  type: 'text_delta' | 'done';
  content?: string;
  inputTokens?: number;
  outputTokens?: number;
}

export interface LLMProvider {
  name: ProviderName;
  modelId: string;

  complete(params: CompletionParams): Promise<CompletionResult>;
  stream(params: CompletionParams): AsyncGenerator<StreamChunk>;
}

export interface ProviderConfig {
  provider: ProviderName;
  apiKey: string;
  model?: string;
}

// Cost per 1K tokens (USD)
export const PROVIDER_COSTS: Record<string, { input: number; output: number }> = {
  'claude-sonnet-4-20250514': { input: 0.003, output: 0.015 },
  'claude-haiku-4-5-20251001': { input: 0.001, output: 0.005 },
  'gpt-4o': { input: 0.0025, output: 0.01 },
  'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
  'llama-3.3-70b-versatile': { input: 0.00059, output: 0.00079 },
  'llama-3.1-8b-instant': { input: 0.00005, output: 0.00008 },
};

export function estimateCost(model: string, inputTokens: number, outputTokens: number): number {
  const rates = PROVIDER_COSTS[model];
  if (!rates) return 0;
  return (inputTokens * rates.input + outputTokens * rates.output) / 1000;
}
