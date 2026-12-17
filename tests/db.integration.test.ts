import { rmSync } from "node:fs";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dataDir = path.join(
  process.cwd(),
  "tests",
  ".tmp",
  `pglite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
);

let dbModule: typeof import("@/lib/db");
let schema: typeof import("@/lib/db/schema");
let conversationsService: typeof import("@/lib/services/conversations");
let attachmentsService: typeof import("@/lib/services/attachments");
let usageService: typeof import("@/lib/services/usage");
let rateLimitService: typeof import("@/lib/services/rate-limit");
let db: Awaited<ReturnType<(typeof import("@/lib/db"))["getDb"]>>;
let userId = "";
let otherUserId = "";

// A valid 1x1 PNG.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = dataDir;
  process.env.DB_AUTO_MIGRATE = "false";
  process.env.RATE_LIMIT_PER_MINUTE = "2";
  delete process.env.DATABASE_URL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  dbModule = await import("@/lib/db");
  schema = await import("@/lib/db/schema");
  conversationsService = await import("@/lib/services/conversations");
  attachmentsService = await import("@/lib/services/attachments");
  usageService = await import("@/lib/services/usage");
  rateLimitService = await import("@/lib/services/rate-limit");

  db = await dbModule.getDb();
  const [user] = await db
    .insert(schema.users)
    .values({ clerkId: "test_user_one", email: "one@example.com", name: "Test One" })
    .returning();
  userId = user.id;
  const [other] = await db
    .insert(schema.users)
    .values({ clerkId: "test_user_two", email: "two@example.com", name: "Test Two" })
    .returning();
  otherUserId = other.id;
}, 60_000);

afterAll(async () => {
  try {
    await dbModule.closeDb();
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
  }
});

describe("database integration", () => {
  it("creates conversations, lists, searches, and serializes details", async () => {
    const conversation = await conversationsService.createConversation(userId, {
      mode: "cook",
      firstMessage: "Pancakes for breakfast",
    });
    expect(conversation.title).toBe("Pancakes for breakfast");
    expect(conversation.mode).toBe("cook");

    const [userMessage] = await db
      .insert(schema.messages)
      .values({
        conversationId: conversation.id,
        userId,
        role: "user",
        content: "We need pancakes for breakfast",
        mode: "cook",
        status: "complete",
      })
      .returning();

    await db.insert(schema.messages).values({
      conversationId: conversation.id,
      userId,
      role: "assistant",
      content: "Use this simple recipe with flour, milk, and eggs.",
      mode: "cook",
      status: "complete",
      provider: "mock",
      model: "lifepilot-demo-v1",
    });

    const list = await conversationsService.listConversations(userId);
    expect(list).toHaveLength(1);
    expect(list[0].preview).toContain("simple recipe");

    const found = await conversationsService.listConversations(userId, { query: "pancakes" });
    expect(found.map((item) => item.id)).toContain(conversation.id);
    const missing = await conversationsService.listConversations(userId, { query: "sushi" });
    expect(missing).toHaveLength(0);

    const detail = await conversationsService.getConversationDetail(userId, conversation.id);
    expect(detail?.messages.map((message) => message.role)).toEqual(["user", "assistant"]);
    expect(detail?.messages[0].content).toBe("We need pancakes for breakfast");

    const [assistantRow] = await db
      .select()
      .from(schema.messages)
      .where(
        and(
          eq(schema.messages.conversationId, conversation.id),
          eq(schema.messages.role, "assistant"),
        ),
      );
    await db.insert(schema.feedback).values({
      messageId: assistantRow.id,
      userId,
      rating: 1,
    });
    const withFeedback = await conversationsService.getConversationDetail(userId, conversation.id);
    expect(withFeedback?.messages[1].feedback).toBe(1);

    const renamed = await conversationsService.renameConversation(
      userId,
      conversation.id,
      "Weekend pancakes",
    );
    expect(renamed?.title).toBe("Weekend pancakes");

    const otherUserDetail = await conversationsService.getConversationDetail(
      otherUserId,
      conversation.id,
    );
    expect(otherUserDetail).toBeNull();
    const otherUserDelete = await conversationsService.deleteConversation(
      otherUserId,
      conversation.id,
    );
    expect(otherUserDelete).toBe(false);

    const firstUserMessageId = userMessage.id;
    expect(firstUserMessageId).toBeTruthy();
  });

  it("stores, serves, and links uploaded images safely", async () => {
    const conversation = await conversationsService.createConversation(userId, {
      mode: "general",
      title: "Image test",
    });
    const [message] = await db
      .insert(schema.messages)
      .values({
        conversationId: conversation.id,
        userId,
        role: "user",
        content: "What is in this image?",
        mode: "general",
        status: "complete",
      })
      .returning();

    const file = new File([PNG], "pixel.png", { type: "image/png" });
    const saved = await attachmentsService.saveImageAttachment(userId, file);
    expect(saved.mimeType).toBe("image/png");
    expect(saved.width).toBe(1);
    expect(saved.height).toBe(1);

    const stored = await attachmentsService.getOwnedAttachment(userId, saved.id);
    expect(stored?.data.slice(0, 4)).toEqual(new Uint8Array([0x89, 0x50, 0x4e, 0x47]));

    const attached = await attachmentsService.attachUnusedImageToMessage({
      userId,
      attachmentId: saved.id,
      messageId: message.id,
    });
    expect(attached?.id).toBe(saved.id);

    const secondAttach = await attachmentsService.attachUnusedImageToMessage({
      userId,
      attachmentId: saved.id,
      messageId: message.id,
    });
    expect(secondAttach).toBeNull();

    const detail = await conversationsService.getConversationDetail(userId, conversation.id);
    expect(detail?.messages[0].attachments).toEqual([
      {
        id: saved.id,
        mimeType: "image/png",
        width: 1,
        height: 1,
        url: `/api/images/${saved.id}`,
      },
    ]);

    const otherOwner = await attachmentsService.getOwnedAttachment(otherUserId, saved.id);
    expect(otherOwner).toBeNull();

    await conversationsService.deleteConversation(userId, conversation.id);
    const cascaded = await db.select().from(schema.messages);
    expect(cascaded.some((row) => row.id === message.id)).toBe(false);
    const attachmentGone = await attachmentsService.getOwnedAttachment(userId, saved.id);
    expect(attachmentGone).toBeNull();
  });

  it("rejects non-image uploads and oversized files", async () => {
    const textFile = new File(["hello"], "notes.txt", { type: "text/plain" });
    await expect(attachmentsService.saveImageAttachment(userId, textFile)).rejects.toThrow(
      /Only JPEG, PNG, WebP, or GIF/i,
    );

    const huge = new File([new Uint8Array(10)], "big.png", { type: "image/png" });
    Object.defineProperty(huge, "size", { value: 10_000_000 });
    await expect(attachmentsService.saveImageAttachment(userId, huge)).rejects.toThrow(
      /too large/i,
    );
  });

  it("records usage and estimates provider cost", async () => {
    await usageService.recordUsage({
      userId,
      kind: "chat",
      mode: "general",
      provider: "gemini",
      model: "gemini-2.5-flash",
      inputTokens: 1_000_000,
      outputTokens: 1_000_000,
    });

    const summary = await usageService.getUsageSummary(userId);
    expect(summary.messagesToday).toBe(1);
    expect(summary.inputTokens).toBe(1_000_000);
    expect(summary.outputTokens).toBe(1_000_000);
    expect(summary.estimatedCostUsd).toBeCloseTo(2.8, 4);
    expect(summary.dailyLimit).toBeGreaterThan(0);

    expect(usageService.estimateCostUsd("mock", "lifepilot-demo-v1", 1000, 1000)).toBe(0);
    expect(usageService.estimateCostUsd("ollama", "llama3.2", 1000, 1000)).toBe(0);
  });

  it("enforces the per-minute chat rate limit via Postgres", async () => {
    const first = await rateLimitService.checkChatRateLimit(userId);
    const second = await rateLimitService.checkChatRateLimit(userId);
    const third = await rateLimitService.checkChatRateLimit(userId);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(third.scope).toBe("minute");
    expect(third.backend).toBe("postgres");
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });
});
