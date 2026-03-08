import Groq from 'groq-sdk';
import type { LLMProvider, CompletionParams, CompletionResult, StreamChunk } from './types.js';

export class GroqProvider implements LLMProvider {
  name = 'groq' as const;
  modelId: string;
  private client: Groq;

  constructor(apiKey: string, model?: string) {
    this.client = new Groq({ apiKey });
    this.modelId = model || 'llama-3.3-70b-versatile';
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
      messages: [
        { role: 'system', content: params.systemPrompt },
        { role: 'user', content: params.userPrompt },
      ],
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        yield { type: 'text_delta', content: delta };
      }
    }

    yield { type: 'done', inputTokens: 0, outputTokens: 0 };
  }
}
