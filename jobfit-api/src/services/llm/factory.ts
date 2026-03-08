import type { LLMProvider, ProviderName } from './types.js';
import { ClaudeProvider } from './claude-provider.js';
import { OpenAIProvider } from './openai-provider.js';
import { GroqProvider } from './groq-provider.js';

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
      case 'groq': {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) throw new Error('GROQ_API_KEY not configured');
        return new GroqProvider(apiKey, model);
      }
      default:
        throw new Error(`Unknown LLM provider: ${provider}`);
    }
  }

  static getDefaultProvider(): ProviderName {
    const envProvider = process.env.LLM_PROVIDER;
    if (envProvider && ['claude', 'openai', 'groq'].includes(envProvider)) {
      return envProvider as ProviderName;
    }
    return 'groq';
  }
}
