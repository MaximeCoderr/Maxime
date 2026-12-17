import type { ModeId } from "@/lib/constants";

export type ProviderId = "openai" | "anthropic" | "gemini" | "openrouter" | "ollama" | "mock";

export interface ProviderImage {
  mimeType: string;
  data: string;
}

export interface AIMessage {
  role: "user" | "assistant";
  content: string;
  images?: ProviderImage[];
}

export interface AIRequest {
  system: string;
  messages: AIMessage[];
  model: string;
  maxTokens: number;
  temperature?: number;
  signal?: AbortSignal;
  mode: ModeId;
  deep: boolean;
}

export type AIStreamEvent =
  | { type: "text"; text: string }
  | { type: "usage"; inputTokens?: number; outputTokens?: number }
  | { type: "done" };

export interface AIProvider {
  id: ProviderId;
  label: string;
  demo: boolean;
  model: string;
  deepModel: string;
  supportsVision: boolean;
  stream(request: AIRequest): AsyncGenerator<AIStreamEvent>;
}

export interface ProviderRuntime {
  provider: ProviderId;
  label: string;
  demo: boolean;
  model: string;
  deepModel: string;
  supportsVision: boolean;
  configured: boolean;
  warning?: string;
}

export class AIProviderError extends Error {
  status?: number;
  code?: string;

  constructor(message: string, options?: { status?: number; code?: string }) {
    super(message);
    this.name = "AIProviderError";
    this.status = options?.status;
    this.code = options?.code;
  }
}
