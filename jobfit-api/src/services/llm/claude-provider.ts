import Anthropic from '@anthropic-ai/sdk';
import type { LLMProvider, CompletionParams, CompletionResult, StreamChunk } from './types.js';

export class ClaudeProvider implements LLMProvider {
  name = 'claude' as const;
  modelId: string;
  private client: Anthropic;

  constructor(apiKey: string, model?: string) {
    this.client = new Anthropic({ apiKey });
    this.modelId = model || 'claude-sonnet-4-20250514';
  }

  async complete(params: CompletionParams): Promise<CompletionResult> {
    const response = await this.client.messages.create({
      model: this.modelId,
      max_tokens: params.maxTokens || 4096,
      temperature: params.temperature ?? 0.3,
      system: params.systemPrompt,
      messages: [{ role: 'user', content: params.userPrompt }],
    });

    const textContent = response.content.find((c) => c.type === 'text');

    return {
      content: textContent?.text || '',
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      model: this.modelId,
    };
  }

  async *stream(params: CompletionParams): AsyncGenerator<StreamChunk> {
    const stream = this.client.messages.stream({
      model: this.modelId,
      max_tokens: params.maxTokens || 4096,
      temperature: params.temperature ?? 0.3,
      system: params.systemPrompt,
      messages: [{ role: 'user', content: params.userPrompt }],
    });

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        yield {
          type: 'text_delta',
          content: event.delta.text,
        };
      }
    }

    const finalMessage = await stream.finalMessage();
    yield {
      type: 'done',
      inputTokens: finalMessage.usage.input_tokens,
      outputTokens: finalMessage.usage.output_tokens,
    };
  }
}
