import type { ProviderId, ProviderRuntime } from "./types";

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic Claude",
  gemini: "Google Gemini",
  openrouter: "OpenRouter",
  ollama: "Local model",
  mock: "LifePilot Demo",
};

/**
 * Friendly aliases so `.env.local` can say `AI_PROVIDER="nemotron"` instead of
 * remembering the full OpenRouter model id.
 */
export const PROVIDER_ALIASES: Record<
  string,
  { provider: ProviderId; aliasModel?: string }
> = {
  local: { provider: "ollama" },
  llama: { provider: "ollama" },
  llama3: { provider: "ollama" },
  nemotron: {
    provider: "openrouter",
    aliasModel: "nvidia/nemotron-3.5-lightning:free",
  },
  "nemotron-3.5": {
    provider: "openrouter",
    aliasModel: "nvidia/nemotron-3.5-lightning:free",
  },
  "nemotron-vl": {
    provider: "openrouter",
    aliasModel: "nvidia/nemotron-3.5-lightning:free",
  },
  "nemotron-super-vl": {
    provider: "openrouter",
    aliasModel: "nvidia/nemotron-3.5-lightning:free",
  },
};

export const NEMOTRON_MODEL = "nvidia/nemotron-3.5-lightning:free";

const PROVIDER_DEFAULTS: Record<
  ProviderId,
  { model: string; baseUrl?: string; keyEnv?: string; supportsVision: boolean }
> = {
  openai: {
    model: "gpt-4.1-mini",
    baseUrl: "https://api.openai.com/v1",
    keyEnv: "OPENAI_API_KEY",
    supportsVision: true,
  },
  anthropic: {
    model: "claude-sonnet-4-5",
    baseUrl: "https://api.anthropic.com",
    keyEnv: "ANTHROPIC_API_KEY",
    supportsVision: true,
  },
  gemini: {
    model: "gemini-2.5-flash",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    keyEnv: "GEMINI_API_KEY",
    supportsVision: true,
  },
  openrouter: {
    model: "openai/gpt-4.1-mini",
    baseUrl: "https://openrouter.ai/api/v1",
    keyEnv: "OPENROUTER_API_KEY",
    supportsVision: true,
  },
  ollama: {
    model: "qwen2.5-coder:7b",
    baseUrl: "http://127.0.0.1:11434/v1",
    supportsVision: false,
  },
  mock: {
    model: "lifepilot-demo-v1",
    supportsVision: false,
  },
};

export function providerApiKey(provider: ProviderId): string {
  const generic = process.env.AI_API_KEY?.trim();
  if (generic) return generic;
  const keyEnv = PROVIDER_DEFAULTS[provider].keyEnv;
  return keyEnv ? (process.env[keyEnv]?.trim() ?? "") : "";
}

export function providerBaseUrl(provider: ProviderId): string {
  if (provider === "ollama") {
    return (
      process.env.OLLAMA_BASE_URL?.trim() ||
      process.env.AI_BASE_URL?.trim() ||
      PROVIDER_DEFAULTS.ollama.baseUrl ||
      "http://127.0.0.1:11434/v1"
    );
  }
  return (
    process.env.AI_BASE_URL?.trim() ||
    PROVIDER_DEFAULTS[provider].baseUrl ||
    ""
  ).replace(/\/+$/, "");
}

function detectProvider(): { provider: ProviderId; aliasModel?: string } {
  const explicit = process.env.AI_PROVIDER?.trim().toLowerCase();
  const allowed: ProviderId[] = ["mock", "openai", "anthropic", "gemini", "openrouter", "ollama"];
  if (explicit && PROVIDER_ALIASES[explicit]) return PROVIDER_ALIASES[explicit];
  if (explicit && allowed.includes(explicit as ProviderId)) {
    return { provider: explicit as ProviderId };
  }
  if (process.env.GEMINI_API_KEY?.trim()) return { provider: "gemini" };
  if (process.env.OPENAI_API_KEY?.trim()) return { provider: "openai" };
  if (process.env.ANTHROPIC_API_KEY?.trim()) return { provider: "anthropic" };
  if (process.env.OPENROUTER_API_KEY?.trim()) return { provider: "openrouter" };
  if (process.env.AI_API_KEY?.trim() && explicit === "openai") return { provider: "openai" };
  // No API key? Default to local Ollama (free, no key). If Ollama is offline,
  // health/settings will show a clear hint and the user can start it.
  return { provider: "ollama" };
}

export function resolveProviderRuntime(): ProviderRuntime {
  const requested = detectProvider();
  const apiKey = providerApiKey(requested.provider);
  const configured =
    requested.provider === "mock" ? true : requested.provider === "ollama" ? true : apiKey.length > 0;

  if (!configured) {
    const label = PROVIDER_LABELS[requested.provider];
    return {
      provider: "mock",
      label: PROVIDER_LABELS.mock,
      demo: true,
      model: PROVIDER_DEFAULTS.mock.model,
      deepModel: PROVIDER_DEFAULTS.mock.model,
      supportsVision: false,
      configured: false,
      warning:
        requested.provider === "openrouter" && requested.aliasModel
          ? `Nemotron runs on OpenRouter and needs a free OpenRouter API key. Add OPENROUTER_API_KEY to .env.local, or keep using the local model. Running in demo mode for now.`
          : `${label} is selected, but its API key is missing. Running in demo mode.`,
    };
  }

  const defaults = PROVIDER_DEFAULTS[requested.provider];
  const model =
    process.env.AI_MODEL?.trim() || requested.aliasModel || defaults.model;
  const deepModel = process.env.AI_DEEP_MODEL?.trim() || model;

  return {
    provider: requested.provider,
    label: PROVIDER_LABELS[requested.provider],
    demo: requested.provider === "mock",
    model,
    deepModel,
    supportsVision: defaults.supportsVision,
    configured,
  };
}

export function getMaxOutputTokens(deep: boolean, provider?: ProviderId) {
  // A CPU-only local model needs much shorter answers to stay responsive.
  const local = provider === "ollama";
  const standard = Number(process.env.AI_MAX_OUTPUT_TOKENS || (local ? 500 : 2000));
  const deepValue = Number(
    process.env.AI_DEEP_MAX_OUTPUT_TOKENS || (local ? 900 : 4000),
  );
  return deep ? Math.max(standard, deepValue) : standard;
}

/**
 * Local CPU inference is slow, so only the last few turns are sent. Cloud
 * providers get a much larger budget.
 */
export function getContextCharLimit(provider?: ProviderId) {
  if (provider === "ollama") {
    return Number(process.env.MAX_LOCAL_CONTEXT_CHARS || 2600);
  }
  return Number(process.env.MAX_CONTEXT_CHARS || 16000);
}

export function getProviderApiKey(provider: ProviderId) {
  return providerApiKey(provider);
}

export function getProviderBaseUrl(provider: ProviderId) {
  return providerBaseUrl(provider);
}
