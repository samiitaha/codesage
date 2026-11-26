import { ModelProvider } from './interface.js';
import { GeminiProvider, resolveGeminiKey } from './gemini.js';
import { GatewayProvider } from './gateway.js';
import { MockProvider } from './mock.js';

export class ProviderRegistry {
  private providers = new Map<string, ModelProvider>();
  private activeProviderName = 'mock';

  constructor() {
    // Register mock provider by default
    const mock = new MockProvider();
    this.providers.set(mock.name, mock);

    // Auto-register Gemini if key is present
    const geminiKey = resolveGeminiKey();
    if (geminiKey) {
      try {
        const gemini = new GeminiProvider(geminiKey);
        this.providers.set(gemini.name, gemini);
        this.activeProviderName = gemini.name;
      } catch {
        // ignore
      }
    }

    // Auto-register Gateway if gateway key is present
    if (process.env.AI_GATEWAY_API_KEY && process.env.AI_GATEWAY_API_KEY.startsWith('vck_')) {
      try {
        const gateway = new GatewayProvider();
        this.providers.set(gateway.name, gateway);
        if (!geminiKey) {
          this.activeProviderName = gateway.name;
        }
      } catch {
        // ignore
      }
    }
  }

  public register(provider: ModelProvider): void {
    this.providers.set(provider.name, provider);
  }

  public use(name: string): boolean {
    if (this.providers.has(name)) {
      this.activeProviderName = name;
      return true;
    }
    return false;
  }

  public getActive(): ModelProvider {
    return this.providers.get(this.activeProviderName) ?? this.providers.get('mock')!;
  }

  public list(): string[] {
    return Array.from(this.providers.keys());
  }
}

export const registry = new ProviderRegistry();
