import "server-only";

import { resolveProviderRuntime } from "./config";
import { createAnthropicProvider } from "./providers/anthropic";
import { createGeminiProvider } from "./providers/gemini";
import { mockProvider } from "./providers/mock";
import { createOpenAICompatibleProvider } from "./providers/openai-compatible";
import type { AIProvider, ProviderRuntime } from "./types";

export function getAIProvider(): { provider: AIProvider; runtime: ProviderRuntime } {
  const runtime = resolveProviderRuntime();

  let provider: AIProvider;
  switch (runtime.provider) {
    case "openai":
    case "openrouter":
    case "ollama":
      provider = createOpenAICompatibleProvider(runtime.provider);
      break;
    case "anthropic":
      provider = createAnthropicProvider();
      break;
    case "gemini":
      provider = createGeminiProvider();
      break;
    default:
      provider = mockProvider;
  }

  provider.model = runtime.model;
  provider.deepModel = runtime.deepModel;
  provider.supportsVision = runtime.supportsVision;

  return { provider, runtime };
}

export { resolveProviderRuntime } from "./config";
export type { AIProvider, ProviderRuntime } from "./types";
