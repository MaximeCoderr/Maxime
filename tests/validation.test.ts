import { describe, expect, it } from "vitest";
import {
  accountDeleteSchema,
  chatRequestSchema,
  conversationPatchSchema,
  feedbackSchema,
  profileSchema,
} from "@/lib/validation";

describe("chatRequestSchema", () => {
  it("accepts a valid request and trims the message", () => {
    const result = chatRequestSchema.parse({
      message: "  Help me debug this  ",
      mode: "code",
      deep: true,
    });
    expect(result.message).toBe("Help me debug this");
    expect(result.mode).toBe("code");
  });

  it("rejects an empty message", () => {
    expect(chatRequestSchema.safeParse({ message: "   ", mode: "general" }).success).toBe(false);
  });

  it("rejects unknown modes", () => {
    expect(
      chatRequestSchema.safeParse({ message: "hello", mode: "astrology" }).success,
    ).toBe(false);
  });

  it("rejects overlong messages", () => {
    expect(
      chatRequestSchema.safeParse({ message: "a".repeat(8001), mode: "general" }).success,
    ).toBe(false);
  });

  it("rejects a malformed conversation id", () => {
    expect(
      chatRequestSchema.safeParse({
        message: "hello",
        mode: "general",
        conversationId: "not-a-uuid",
      }).success,
    ).toBe(false);
  });
});

describe("profileSchema", () => {
  it("accepts valid preferences", () => {
    const result = profileSchema.parse({
      displayName: "Asha",
      language: "hi",
      skillLevel: "intermediate",
      theme: "dark",
      voiceEnabled: true,
    });
    expect(result.language).toBe("hi");
    expect(result.theme).toBe("dark");
  });

  it("rejects unsupported themes and languages", () => {
    expect(profileSchema.safeParse({ theme: "blue" }).success).toBe(false);
    expect(profileSchema.safeParse({ language: "fr" }).success).toBe(false);
  });

  it("caps custom instructions", () => {
    expect(profileSchema.safeParse({ customInstructions: "a".repeat(1201) }).success).toBe(false);
  });
});

describe("conversationPatchSchema", () => {
  it("accepts a title or mode", () => {
    expect(conversationPatchSchema.safeParse({ title: "Groceries" }).success).toBe(true);
    expect(conversationPatchSchema.safeParse({ mode: "cook" }).success).toBe(true);
  });

  it("rejects an empty patch", () => {
    expect(conversationPatchSchema.safeParse({}).success).toBe(false);
  });

  it("rejects an empty title", () => {
    expect(conversationPatchSchema.safeParse({ title: "   " }).success).toBe(false);
  });
});

describe("feedbackSchema", () => {
  it("accepts a thumbs rating", () => {
    const id = "6f0a4d0b-0f4a-4c2b-9d1e-1d1b1c1a1b1c";
    expect(feedbackSchema.safeParse({ messageId: id, rating: 1 }).success).toBe(true);
    expect(feedbackSchema.safeParse({ messageId: id, rating: -1 }).success).toBe(true);
    expect(feedbackSchema.safeParse({ messageId: id, rating: 5 }).success).toBe(false);
  });
});

describe("accountDeleteSchema", () => {
  it("only accepts the exact confirmation", () => {
    expect(accountDeleteSchema.safeParse({ confirmation: "DELETE" }).success).toBe(true);
    expect(accountDeleteSchema.safeParse({ confirmation: "delete" }).success).toBe(false);
  });
});
