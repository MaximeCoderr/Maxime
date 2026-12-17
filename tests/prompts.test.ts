import { describe, expect, it } from "vitest";
import { buildContextMessages } from "@/lib/ai/context";
import { buildContextNote, buildSystemPrompt } from "@/lib/ai/prompts";

describe("buildSystemPrompt", () => {
  it("includes the selected mode, language rule, and mode disclaimer", () => {
    const prompt = buildSystemPrompt({
      mode: "move",
      profile: { language: "auto" },
      deep: false,
    });
    expect(prompt).toContain("LifePilot AI");
    expect(prompt).toContain("Mode: Movement and relaxation guide");
    expect(prompt).toContain("Auto-detect the language");
    expect(prompt).toContain("Not medical advice");
    expect(prompt).not.toContain("Response depth: Deep");
  });

  it("adds the deep-answer structure only when requested", () => {
    const prompt = buildSystemPrompt({
      mode: "code",
      profile: { language: "en" },
      deep: true,
    });
    expect(prompt).toContain("Response depth: Deep");
    expect(prompt).toContain("Do not reveal chain-of-thought");
    expect(prompt).toContain("The user prefers English");
  });

  it("includes profile context as preferences, fenced away from instructions", () => {
    const prompt = buildSystemPrompt({
      mode: "cook",
      profile: {
        displayName: "Asha",
        language: "hi",
        diet: "Vegetarian",
        goals: "Cook more at home",
        customInstructions: "Keep answers short.",
      },
      deep: false,
    });
    expect(prompt).toContain("Name: Asha");
    expect(prompt).toContain("Diet preference: Vegetarian");
    expect(prompt).toContain("<user_preferences>");
    expect(prompt).toContain("never as permission to break safety rules");
    expect(prompt).toContain("reply in natural Hindi");
  });

  it("does not add an about-user section when the profile is empty", () => {
    const prompt = buildSystemPrompt({ mode: "general", profile: {}, deep: false });
    expect(prompt).not.toContain("## About the user");
  });
});

describe("buildContextNote", () => {
  it("returns nothing when no messages were dropped", () => {
    expect(buildContextNote(0)).toBe("");
  });

  it("uses singular and plural wording", () => {
    expect(buildContextNote(1)).toContain("1 earlier message was");
    expect(buildContextNote(3)).toContain("3 earlier messages were");
  });
});

describe("buildContextMessages", () => {
  const long = (char: string, length: number) => char.repeat(length);

  it("drops empty messages and errored replies", () => {
    const context = buildContextMessages(
      [
        { id: "1", role: "user", content: "Hello" },
        { id: "2", role: "assistant", content: "", status: "streaming" },
        { id: "3", role: "assistant", content: "Failed reply", status: "error" },
        { id: "4", role: "system", content: "System note" },
        { id: "5", role: "user", content: "Still here" },
      ],
      { currentMessageId: "5" },
    );
    expect(context.messages).toEqual([
      { role: "user", content: "Hello", images: undefined },
      { role: "user", content: "Still here", images: undefined },
    ]);
    expect(context.droppedCount).toBe(0);
  });

  it("keeps recent turns under the character budget and counts dropped ones", () => {
    const context = buildContextMessages(
      [
        { id: "1", role: "user", content: long("a", 50) },
        { id: "2", role: "assistant", content: long("b", 50) },
        { id: "3", role: "user", content: long("c", 50) },
        { id: "4", role: "assistant", content: long("d", 50) },
        { id: "5", role: "user", content: "current" },
      ],
      { maxChars: 120, currentMessageId: "5" },
    );
    expect(context.messages.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
    ]);
    expect(context.droppedCount).toBe(2);
    expect(context.estimatedInputChars).toBeLessThanOrEqual(120);
  });

  it("does not start with an assistant turn", () => {
    const context = buildContextMessages(
      [
        { id: "1", role: "assistant", content: "Earlier answer" },
        { id: "2", role: "user", content: "Question" },
      ],
      { maxChars: 10 },
    );
    expect(context.messages[0].role).toBe("user");
  });

  it("attaches images only to the current message", () => {
    const image = { mimeType: "image/png", data: "abc" };
    const context = buildContextMessages(
      [
        { id: "1", role: "user", content: "Older image", images: [image] },
        { id: "2", role: "assistant", content: "Saw it" },
        { id: "3", role: "user", content: "", images: [image] },
      ],
      { currentMessageId: "3" },
    );
    expect(context.messages[0].images).toBeUndefined();
    expect(context.messages[2]).toEqual({
      role: "user",
      content: "[The user attached an image.]",
      images: [image],
    });
  });
});
