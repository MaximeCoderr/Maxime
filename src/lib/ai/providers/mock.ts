import { estimateTokens, sleep } from "@/lib/utils";
import type { AIProvider, AIRequest, AIStreamEvent } from "../types";
import { buildMockResponse } from "./mock-content";

function abortError() {
  return new DOMException("The response was stopped.", "AbortError");
}

export const mockProvider: AIProvider = {
  id: "mock",
  label: "LifePilot Demo",
  demo: true,
  model: "lifepilot-demo-v1",
  deepModel: "lifepilot-demo-v1",
  supportsVision: false,

  async *stream(request: AIRequest): AsyncGenerator<AIStreamEvent> {
    const lastUserMessage =
      [...request.messages].reverse().find((message) => message.role === "user")?.content ?? "";
    const response = buildMockResponse({
      mode: request.mode,
      message: lastUserMessage,
      deep: request.deep,
    });

    const delay = Math.max(0, Number(process.env.MOCK_STREAM_DELAY_MS ?? 9));
    const words = response.match(/\S+\s*/g) ?? [response];
    const groupSize = 3;

    for (let index = 0; index < words.length; index += groupSize) {
      if (request.signal?.aborted) throw abortError();
      const chunk = words.slice(index, index + groupSize).join("");
      yield { type: "text", text: chunk };
      if (delay > 0) await sleep(delay);
    }

    const inputTokens = estimateTokens(
      request.system + request.messages.map((message) => message.content).join("\n"),
    );
    const outputTokens = estimateTokens(response);
    yield { type: "usage", inputTokens, outputTokens };
    yield { type: "done" };
  },
};
