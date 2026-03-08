import OpenAI from 'openai';
import type { LLMProvider, CompletionParams, CompletionResult, StreamChunk } from './types.js';

export class OpenAIProvider implements LLMProvider {
  name = 'openai' as const;
  modelId: string;
  private client: OpenAI;

  constructor(apiKey: string, model?: string, baseURL?: string) {
    this.client = new OpenAI({ apiKey, ...(baseURL ? { baseURL } : {}) });
    this.modelId = model || 'gpt-4o';
  }

  async complete(params: CompletionParams): Promise<CompletionResult> {
    const response = await this.client.chat.completions.create({
      model: this.modelId,
      temperature: params.temperature ?? 0.3,
      max_tokens: params.maxTokens || 4096,
      response_format: params.responseFormat === 'json' ? { type: 'json_object' } : undefined,
      messages: [
        { role: 'system', content: params.systemPrompt },
        { role: 'user', content: params.userPrompt },
      ],
    });

    return {
      content: response.choices[0]?.message?.content || '',
      inputTokens: response.usage?.prompt_tokens || 0,
      outputTokens: response.usage?.completion_tokens || 0,
      model: this.modelId,
    };
  }

  async *stream(params: CompletionParams): AsyncGenerator<StreamChunk> {
    const stream = await this.client.chat.completions.create({
      model: this.modelId,
      temperature: params.temperature ?? 0.3,
      max_tokens: params.maxTokens || 4096,
      stream: true,
      stream_options: { include_usage: true },
      messages: [
        { role: 'system', content: params.systemPrompt },
        { role: 'user', content: params.userPrompt },
      ],
    });

    let inputTokens = 0;
    let outputTokens = 0;

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        yield { type: 'text_delta', content: delta };
      }

      if (chunk.usage) {
        inputTokens = chunk.usage.prompt_tokens;
        outputTokens = chunk.usage.completion_tokens;
      }
    }

    yield { type: 'done', inputTokens, outputTokens };
  }
}
