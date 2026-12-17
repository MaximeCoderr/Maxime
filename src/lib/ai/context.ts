import type { AIMessage, ProviderImage } from "./types";

export interface HistoryMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  status?: string;
  images?: ProviderImage[];
}

export interface BuiltContext {
  messages: AIMessage[];
  droppedCount: number;
  estimatedInputChars: number;
}

/**
 * Keeps the most recent conversation turns under a character budget. The
 * system prompt and profile context are added separately, so we leave room for
 * the model to answer.
 */
export function buildContextMessages(
  history: HistoryMessage[],
  options?: { maxChars?: number; currentMessageId?: string },
): BuiltContext {
  const maxChars = options?.maxChars ?? Number(process.env.MAX_CONTEXT_CHARS || 16000);
  const usable = history.filter((message) => {
    if (message.role === "system") return false;
    if (message.status === "error") return false;
    return message.content.trim().length > 0 || (message.images?.length ?? 0) > 0;
  });

  const selected: HistoryMessage[] = [];
  let total = 0;
  let droppedCount = 0;

  for (let index = usable.length - 1; index >= 0; index -= 1) {
    const message = usable[index];
    const contentLength = message.content.length + (message.images?.length ? 1200 : 0);
    if (selected.length >= 2 && total + contentLength > maxChars) {
      droppedCount += index + 1;
      break;
    }
    selected.unshift(message);
    total += contentLength;
  }

  while (selected[0]?.role === "assistant") {
    selected.shift();
    droppedCount += 1;
  }

  const messages: AIMessage[] = selected.map((message) => {
    const isCurrent = options?.currentMessageId
      ? message.id === options.currentMessageId
      : false;
    return {
      role: message.role === "assistant" ? "assistant" : "user",
      content:
        message.content.trim() ||
        (message.images?.length ? "[The user attached an image.]" : ""),
      images: isCurrent ? message.images : undefined,
    };
  });

  return {
    messages,
    droppedCount,
    estimatedInputChars: total,
  };
}
