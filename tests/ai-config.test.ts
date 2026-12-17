import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getContextCharLimit,
  getMaxOutputTokens,
  getProviderBaseUrl,
  resolveProviderRuntime,
} from "@/lib/ai/config";

function clearProviderEnv() {
  for (const key of [
    "AI_PROVIDER",
    "AI_MODEL",
    "AI_DEEP_MODEL",
    "AI_API_KEY",
    "AI_BASE_URL",
    "OPENAI_API_KEY",
    "ANTHROPIC_API_KEY",
    "GEMINI_API_KEY",
    "OPENROUTER_API_KEY",
    "OLLAMA_BASE_URL",
    "AI_MAX_OUTPUT_TOKENS",
    "AI_DEEP_MAX_OUTPUT_TOKENS",
    "MAX_CONTEXT_CHARS",
    "MAX_LOCAL_CONTEXT_CHARS",
  ]) {
    vi.stubEnv(key, "");
  }
}

beforeEach(clearProviderEnv);
afterEach(() => vi.unstubAllEnvs());

describe("local Llama provider", () => {
  it("runs without any API key", () => {
    vi.stubEnv("AI_PROVIDER", "ollama");

    const runtime = resolveProviderRuntime();

    expect(runtime.provider).toBe("ollama");
    expect(runtime.label).toBe("Local model");
    expect(runtime.demo).toBe(false);
    expect(runtime.configured).toBe(true);
    expect(runtime.model).toBe("qwen2.5-coder:7b");
    expect(runtime.warning).toBeUndefined();
  });

  it("accepts local and llama aliases", () => {
    vi.stubEnv("AI_PROVIDER", "local");
    expect(resolveProviderRuntime().provider).toBe("ollama");

    vi.stubEnv("AI_PROVIDER", "llama");
    expect(resolveProviderRuntime().provider).toBe("ollama");
  });

  it("selects Nemotron on OpenRouter when a key is present", () => {
    vi.stubEnv("AI_PROVIDER", "nemotron");
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");

    const runtime = resolveProviderRuntime();

    expect(runtime.provider).toBe("openrouter");
    expect(runtime.model).toBe("nvidia/nemotron-3.5-lightning:free");
    expect(runtime.demo).toBe(false);
    expect(runtime.configured).toBe(true);
  });

  it("explains that Nemotron needs a free OpenRouter key", () => {
    vi.stubEnv("AI_PROVIDER", "nemotron");

    const runtime = resolveProviderRuntime();

    expect(runtime.provider).toBe("mock");
    expect(runtime.demo).toBe(true);
    expect(runtime.warning).toContain("OpenRouter");
    expect(runtime.warning).toContain("Nemotron");
  });

  it("uses the configured local model and base URL", () => {
    vi.stubEnv("AI_PROVIDER", "ollama");
    vi.stubEnv("AI_MODEL", "llama3.2:3b");
    vi.stubEnv("OLLAMA_BASE_URL", "http://127.0.0.1:59999/v1");

    const runtime = resolveProviderRuntime();

    expect(runtime.model).toBe("llama3.2:3b");
    expect(getProviderBaseUrl("ollama")).toBe("http://127.0.0.1:59999/v1");
  });

  it("defaults to localhost on port 11434", () => {
    expect(getProviderBaseUrl("ollama")).toBe("http://127.0.0.1:11434/v1");
  });

  it("selects Ollama when only OLLAMA_BASE_URL is configured", () => {
    vi.stubEnv("OLLAMA_BASE_URL", "http://127.0.0.1:11434/v1");
    expect(resolveProviderRuntime().provider).toBe("ollama");
  });
});

describe("provider fallbacks", () => {
  it("falls back to demo when a cloud key is missing", () => {
    vi.stubEnv("AI_PROVIDER", "gemini");

    const runtime = resolveProviderRuntime();

    expect(runtime.provider).toBe("mock");
    expect(runtime.demo).toBe(true);
    expect(runtime.configured).toBe(false);
    expect(runtime.warning).toContain("Gemini");
  });

  it("keeps explicit demo mode deterministic", () => {
    vi.stubEnv("AI_PROVIDER", "mock");

    const runtime = resolveProviderRuntime();

    expect(runtime.provider).toBe("mock");
    expect(runtime.demo).toBe(true);
    expect(runtime.model).toBe("lifepilot-demo-v1");
  });
});

describe("output limits", () => {
  it("keeps local CPU answers short", () => {
    expect(getMaxOutputTokens(false, "ollama")).toBe(500);
    expect(getMaxOutputTokens(true, "ollama")).toBe(900);
  });

  it("keeps the larger limits for cloud providers", () => {
    expect(getMaxOutputTokens(false, "openai")).toBe(2000);
    expect(getMaxOutputTokens(true, "openai")).toBe(4000);
  });

  it("sends less history to local models", () => {
    expect(getContextCharLimit("ollama")).toBe(2600);
    expect(getContextCharLimit("openai")).toBe(16000);
  });
});
