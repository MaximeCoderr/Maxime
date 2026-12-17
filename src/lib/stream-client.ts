import type { StreamEvent } from "@/types/chat";

export const CONVERSATIONS_CHANGED_EVENT = "lifepilot:conversations-changed";
export const NEW_CHAT_EVENT = "lifepilot:new-chat";

export function notifyConversationsChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CONVERSATIONS_CHANGED_EVENT));
}

export async function consumeEventStream(
  response: Response,
  onEvent: (event: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (!response.body) {
    throw new Error("The server returned an empty response.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      if (signal?.aborted) break;
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      let boundary = buffer.indexOf("\n\n");

      while (boundary !== -1) {
        const rawEvent = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf("\n\n");

        const dataLines = rawEvent
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart());

        if (dataLines.length === 0) continue;
        const data = dataLines.join("\n");
        if (!data || data === "[DONE]") continue;

        try {
          onEvent(JSON.parse(data) as StreamEvent);
        } catch {
          // Ignore malformed frames; the stream may include keep-alives.
        }
      }
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // The reader may already be closed.
    }
    reader.releaseLock();
  }
}
