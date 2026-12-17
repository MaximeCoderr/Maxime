import { describe, expect, it } from "vitest";
import { consumeEventStream } from "@/lib/stream-client";
import type { StreamEvent } from "@/types/chat";

function streamFrom(chunks: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

describe("consumeEventStream", () => {
  it("parses complete SSE frames split across chunks", async () => {
    const events: StreamEvent[] = [];
    const response = new Response(
      streamFrom([
        'data: {"type":"meta","conversationId":"c1","conversationTitle":"Test","userMessageId":"u1",',
        '"assistantMessageId":"a1","provider":"mock","model":"demo","demo":true,"mode":"general"}\n\n',
        'data: {"type":"delta","text":"Hello"}\n\n',
        'data: {"type":"done","status":"complete"}\n\n',
      ]),
    );

    await consumeEventStream(response, (event) => events.push(event));

    expect(events).toHaveLength(3);
    expect(events[0]).toMatchObject({ type: "meta", conversationId: "c1", demo: true });
    expect(events[1]).toEqual({ type: "delta", text: "Hello" });
    expect(events[2]).toEqual({ type: "done", status: "complete" });
  });

  it("ignores malformed JSON, comments, and [DONE] frames", async () => {
    const events: StreamEvent[] = [];
    const response = new Response(
      streamFrom([
        ":\n\n",
        "data: not-json\n\n",
        "data: [DONE]\n\n",
        'data: {"type":"delta","text":"ok"}\n\n',
      ]),
    );

    await consumeEventStream(response, (event) => events.push(event));
    expect(events).toEqual([{ type: "delta", text: "ok" }]);
  });

  it("supports multi-line data frames", async () => {
    const events: StreamEvent[] = [];
    const response = new Response(
      streamFrom(['data: {"type":"delta",\ndata: "text":"two lines"}\n\n']),
    );

    await consumeEventStream(response, (event) => events.push(event));
    expect(events).toEqual([{ type: "delta", text: "two lines" }]);
  });

  it("stops reading when the signal is aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const events: StreamEvent[] = [];
    const response = new Response(
      streamFrom(['data: {"type":"delta","text":"should not arrive"}\n\n']),
    );

    await consumeEventStream(response, (event) => events.push(event), controller.signal);
    expect(events).toHaveLength(0);
  });

  it("throws when the response has no body", async () => {
    const response = new Response(null);
    await expect(consumeEventStream(response, () => undefined)).rejects.toThrow(
      /empty response/i,
    );
  });
});
