import type { LLMProvider, ProviderName } from './types.js';
import { ClaudeProvider } from './claude-provider.js';
import { OpenAIProvider } from './openai-provider.js';

export class LLMProviderFactory {
  static create(provider: ProviderName, model?: string): LLMProvider {
    switch (provider) {
      case 'claude': {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured');
        return new ClaudeProvider(apiKey, model);
      }
      case 'openai': {
        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) throw new Error('OPENAI_API_KEY not configured');
        return new OpenAIProvider(apiKey, model);
      }
      default:
        throw new Error(`Unknown LLM provider: ${provider}`);
    }
  }
}
