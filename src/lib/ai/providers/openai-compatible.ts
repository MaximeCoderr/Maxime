import { getProviderApiKey, getProviderBaseUrl, PROVIDER_LABELS } from "../config";
import { parseSSE, readErrorBody } from "../sse";
import {
  AIProviderError,
  type AIProvider,
  type AIMessage,
  type AIRequest,
  type AIStreamEvent,
  type ProviderId,
} from "../types";

interface OpenAIChunk {
  choices?: Array<{
    delta?: {
      content?: string | Array<{ type?: string; text?: string }>;
    };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
  error?: { message?: string; type?: string };
}

function toOpenAIMessage(message: AIMessage) {
  if (message.role === "user" && message.images?.length) {
    return {
      role: message.role,
      content: [
        { type: "text", text: message.content },
        ...message.images.map((image) => ({
          type: "image_url",
          image_url: {
            url: `data:${image.mimeType};base64,${image.data}`,
            detail: "auto",
          },
        })),
      ],
    };
  }
  return { role: message.role, content: message.content };
}

export function createOpenAICompatibleProvider(
  provider: Exclude<ProviderId, "anthropic" | "gemini" | "mock">,
  options?: { baseUrl?: string; apiKey?: string; label?: string; supportsVision?: boolean },
): AIProvider {
  const baseUrl = (options?.baseUrl || getProviderBaseUrl(provider)).replace(/\/+$/, "");
  const apiKey = options?.apiKey ?? getProviderApiKey(provider);
  const isOpenRouter = provider === "openrouter";
  const isOllama = provider === "ollama";
  const label = options?.label || PROVIDER_LABELS[provider];

  return {
    id: provider,
    label,
    demo: false,
    model: "",
    deepModel: "",
    supportsVision: options?.supportsVision ?? (isOllama ? false : true),
    async *stream(request: AIRequest): AsyncGenerator<AIStreamEvent> {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      if (isOpenRouter) {
        headers["HTTP-Referer"] = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        headers["X-Title"] = "LifePilot AI";
      }

      const payload: Record<string, unknown> = {
        model: request.model,
        messages: [
          { role: "system", content: request.system },
          ...request.messages.map(toOpenAIMessage),
        ],
        stream: true,
        temperature: request.temperature ?? 0.7,
      };
      if (provider === "openai") {
        payload.max_completion_tokens = request.maxTokens;
      } else {
        payload.max_tokens = request.maxTokens;
      }
      if (provider === "openai" || isOpenRouter) {
        payload.stream_options = { include_usage: true };
      }

      let response: Response;
      try {
        response = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
          signal: request.signal,
        });
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") throw error;
        throw new AIProviderError(
          isOllama
            ? "Could not reach your local Ollama model. Start Ollama (`ollama serve`) and try again."
            : `Could not reach ${label}. ${label.toLowerCase().includes("lm studio") ? "Start LM Studio Local Server (port 1234) and try again." : "Check your connection and provider settings."}`,
          { code: "network_error" },
        );
      }

      if (!response.ok) {
        if ((isOllama || label.toLowerCase().includes("lm studio")) && response.status === 404) {
          throw new AIProviderError(
            isOllama
              ? `The local model "${request.model}" is not installed. Run \`ollama pull ${request.model}\` and try again.`
              : `The model "${request.model}" is not loaded in LM Studio. Open LM Studio and load it in the Local Server.`,
            { status: 404, code: "model_missing" },
          );
        }
        const detail = await readErrorBody(response);
        throw new AIProviderError(detail, {
          status: response.status,
          code: response.status === 401 ? "auth_error" : "provider_error",
        });
      }
      if (!response.body) {
        throw new AIProviderError("The provider returned an empty response.", {
          code: "empty_response",
        });
      }

      for await (const event of parseSSE(response.body)) {
        if (event.data === "[DONE]") break;
        if (!event.data.trim()) continue;

        let chunk: OpenAIChunk;
        try {
          chunk = JSON.parse(event.data) as OpenAIChunk;
        } catch {
          continue;
        }

        if (chunk.error?.message) {
          throw new AIProviderError(chunk.error.message, { code: "provider_error" });
        }

        const delta = chunk.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta) {
          yield { type: "text", text: delta };
        } else if (Array.isArray(delta)) {
          for (const part of delta) {
            if (part.text) yield { type: "text", text: part.text };
          }
        }

        if (chunk.usage) {
          yield {
            type: "usage",
            inputTokens: chunk.usage.prompt_tokens,
            outputTokens: chunk.usage.completion_tokens,
          };
        }
      }

      yield { type: "done" };
    },
  };
}
