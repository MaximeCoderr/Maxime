import { getProviderApiKey, getProviderBaseUrl } from "../config";
import { parseSSE, readErrorBody } from "../sse";
import {
  AIProviderError,
  type AIProvider,
  type AIMessage,
  type AIRequest,
  type AIStreamEvent,
} from "../types";

interface AnthropicEvent {
  type?: string;
  delta?: { type?: string; text?: string };
  message?: { usage?: { input_tokens?: number; output_tokens?: number } };
  usage?: { input_tokens?: number; output_tokens?: number };
  error?: { message?: string; type?: string };
}

function normalizeMessages(messages: AIMessage[]) {
  const normalized: Array<{ role: "user" | "assistant"; content: unknown }> = [];

  for (const message of messages) {
    if (message.role === "user" && message.images?.length) {
      normalized.push({
        role: "user",
        content: [
          ...message.images.map((image) => ({
            type: "image",
            source: {
              type: "base64",
              media_type: image.mimeType,
              data: image.data,
            },
          })),
          { type: "text", text: message.content },
        ],
      });
    } else {
      normalized.push({ role: message.role, content: message.content });
    }
  }

  // Claude requires alternating roles and a user-first conversation.
  const merged: Array<{ role: "user" | "assistant"; content: unknown }> = [];
  for (const message of normalized) {
    const previous = merged[merged.length - 1];
    if (previous && previous.role === message.role) {
      if (typeof previous.content === "string" && typeof message.content === "string") {
        previous.content = `${previous.content}\n\n${message.content}`;
      } else {
        const previousBlocks = Array.isArray(previous.content)
          ? previous.content
          : [{ type: "text", text: String(previous.content) }];
        const nextBlocks = Array.isArray(message.content)
          ? message.content
          : [{ type: "text", text: String(message.content) }];
        previous.content = [...previousBlocks, ...nextBlocks];
      }
    } else {
      merged.push({ ...message });
    }
  }
  while (merged[0]?.role === "assistant") merged.shift();
  return merged;
}

export function createAnthropicProvider(): AIProvider {
  const baseUrl = getProviderBaseUrl("anthropic");
  const apiKey = getProviderApiKey("anthropic");

  return {
    id: "anthropic",
    label: "Anthropic Claude",
    demo: false,
    model: "",
    deepModel: "",
    supportsVision: true,
    async *stream(request: AIRequest): AsyncGenerator<AIStreamEvent> {
      const response = await fetch(`${baseUrl}/v1/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: request.model,
          system: request.system,
          messages: normalizeMessages(request.messages),
          max_tokens: request.maxTokens,
          temperature: request.temperature ?? 0.7,
          stream: true,
        }),
        signal: request.signal,
      }).catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") throw error;
        throw new AIProviderError(
          "Could not reach Anthropic. Check your connection and API key.",
          { code: "network_error" },
        );
      });

      if (!response.ok) {
        const detail = await readErrorBody(response);
        throw new AIProviderError(detail, {
          status: response.status,
          code: response.status === 401 ? "auth_error" : "provider_error",
        });
      }
      if (!response.body) {
        throw new AIProviderError("Anthropic returned an empty response.", {
          code: "empty_response",
        });
      }

      for await (const event of parseSSE(response.body)) {
        if (!event.data.trim()) continue;
        let payload: AnthropicEvent;
        try {
          payload = JSON.parse(event.data) as AnthropicEvent;
        } catch {
          continue;
        }

        if (payload.type === "error" || payload.error) {
          throw new AIProviderError(
            payload.error?.message || "Anthropic returned an error.",
            { code: "provider_error" },
          );
        }

        if (payload.type === "content_block_delta" && payload.delta?.text) {
          yield { type: "text", text: payload.delta.text };
        }

        if (payload.type === "message_start" && payload.message?.usage) {
          yield {
            type: "usage",
            inputTokens: payload.message.usage.input_tokens,
            outputTokens: payload.message.usage.output_tokens,
          };
        }
        if (payload.type === "message_delta" && payload.usage) {
          yield {
            type: "usage",
            inputTokens: payload.usage.input_tokens,
            outputTokens: payload.usage.output_tokens,
          };
        }
        if (payload.type === "message_stop") break;
      }

      yield { type: "done" };
    },
  };
}
