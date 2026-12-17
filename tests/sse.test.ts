import { describe, expect, it } from "vitest";
import { parseSSE, readErrorBody } from "@/lib/ai/sse";

function streamFrom(chunks: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>) {
  const events: Array<{ event?: string; data: string }> = [];
  for await (const event of parseSSE(stream)) events.push(event);
  return events;
}

describe("parseSSE", () => {
  it("parses named events and multi-line data", async () => {
    const events = await collect(
      streamFrom([
        "event: message_start\ndata: {\"a\":1}\n\n",
        "data: line one\ndata: line two\n\n",
      ]),
    );
    expect(events).toEqual([
      { event: "message_start", data: '{"a":1}' },
      { event: undefined, data: "line one\nline two" },
    ]);
  });

  it("handles CRLF line endings and split frames", async () => {
    const events = await collect(streamFrom(["data: hel", "lo\r\n\r\n"]));
    expect(events).toEqual([{ event: undefined, data: "hello" }]);
  });

  it("yields a trailing frame without a blank line", async () => {
    const events = await collect(streamFrom(["data: end"]));
    expect(events).toEqual([{ event: undefined, data: "end" }]);
  });

  it("ignores empty data frames", async () => {
    const events = await collect(streamFrom(["\n\n", "event: ping\n\n"]));
    expect(events).toEqual([]);
  });
});

describe("readErrorBody", () => {
  it("reads a string error", async () => {
    expect(await readErrorBody(Response.json({ error: "Bad key" }, { status: 401 }))).toBe(
      "Bad key",
    );
  });

  it("reads a nested error message", async () => {
    expect(
      await readErrorBody(
        Response.json({ error: { message: "Model overloaded" } }, { status: 503 }),
      ),
    ).toBe("Model overloaded");
  });

  it("falls back to a truncated plain-text body", async () => {
    const text = "x".repeat(600);
    expect(await readErrorBody(new Response(text, { status: 500 }))).toHaveLength(400);
  });

  it("falls back to the status when the body is empty", async () => {
    expect(await readErrorBody(new Response("", { status: 502 }))).toMatch(/502/);
  });
});
