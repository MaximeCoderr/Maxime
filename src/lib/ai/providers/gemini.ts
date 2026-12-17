import { getProviderApiKey, getProviderBaseUrl } from "../config";
import { parseSSE, readErrorBody } from "../sse";
import {
  AIProviderError,
  type AIProvider,
  type AIMessage,
  type AIRequest,
  type AIStreamEvent,
} from "../types";

interface GeminiEvent {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string; thought?: boolean }>;
    };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
  error?: { message?: string; status?: string };
}

function toGeminiContent(message: AIMessage) {
  const parts: Array<Record<string, unknown>> = [];
  for (const image of message.images ?? []) {
    parts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.data,
      },
    });
  }
  parts.push({ text: message.content });
  return {
    role: message.role === "assistant" ? "model" : "user",
    parts,
  };
}

export function createGeminiProvider(): AIProvider {
  const baseUrl = getProviderBaseUrl("gemini");
  const apiKey = getProviderApiKey("gemini");

  return {
    id: "gemini",
    label: "Google Gemini",
    demo: false,
    model: "",
    deepModel: "",
    supportsVision: true,
    async *stream(request: AIRequest): AsyncGenerator<AIStreamEvent> {
      const url = `${baseUrl}/models/${encodeURIComponent(
        request.model,
      )}:streamGenerateContent?alt=sse`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.system }] },
          contents: request.messages.map(toGeminiContent),
          generationConfig: {
            maxOutputTokens: request.maxTokens,
            temperature: request.temperature ?? 0.7,
          },
        }),
        signal: request.signal,
      }).catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") throw error;
        throw new AIProviderError(
          "Could not reach Google Gemini. Check your connection and API key.",
          { code: "network_error" },
        );
      });

      if (!response.ok) {
        const detail = await readErrorBody(response);
        throw new AIProviderError(detail, {
          status: response.status,
          code: response.status === 401 || response.status === 403 ? "auth_error" : "provider_error",
        });
      }
      if (!response.body) {
        throw new AIProviderError("Gemini returned an empty response.", {
          code: "empty_response",
        });
      }

      for await (const event of parseSSE(response.body)) {
        if (!event.data.trim()) continue;
        let payload: GeminiEvent;
        try {
          payload = JSON.parse(event.data) as GeminiEvent;
        } catch {
          continue;
        }

        if (payload.error?.message) {
          throw new AIProviderError(payload.error.message, { code: "provider_error" });
        }
        if (payload.promptFeedback?.blockReason) {
          throw new AIProviderError(
            `Gemini blocked this request (${payload.promptFeedback.blockReason}). Try rephrasing it.`,
            { code: "content_blocked" },
          );
        }

        for (const part of payload.candidates?.[0]?.content?.parts ?? []) {
          if (!part.thought && part.text) {
            yield { type: "text", text: part.text };
          }
        }

        if (payload.usageMetadata) {
          yield {
            type: "usage",
            inputTokens: payload.usageMetadata.promptTokenCount,
            outputTokens: payload.usageMetadata.candidatesTokenCount,
          };
        }
      }

      yield { type: "done" };
    },
  };
}
