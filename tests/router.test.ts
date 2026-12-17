import { describe, expect, it } from "vitest";
import { detectMode, suggestDeepAnswer } from "@/lib/ai/router";

describe("detectMode", () => {
  it("detects coding requests", () => {
    const result = detectMode("Fix this React bug in my component");
    expect(result.mode).toBe("code");
    expect(result.confidence).toBe("high");
  });

  it("detects cooking requests", () => {
    expect(detectMode("I have rice, eggs, and spinach for dinner").mode).toBe("cook");
  });

  it("detects earning requests", () => {
    expect(detectMode("How can I earn money with a freelance client?").mode).toBe("earn");
  });

  it("detects daily-life requests", () => {
    expect(detectMode("Plan my week and help me build a morning routine").mode).toBe("life");
  });

  it("detects movement requests", () => {
    expect(detectMode("Give me a 10 minute yoga stretch").mode).toBe("move");
  });

  it("detects Hindi movement requests", () => {
    const result = detectMode("मुझे योग और स्ट्रेच सिखाओ");
    expect(result.mode).toBe("move");
  });

  it("falls back to general when nothing matches", () => {
    const result = detectMode("Hello, how are you today?");
    expect(result.mode).toBe("general");
    expect(result.confidence).toBe("low");
  });
});

describe("suggestDeepAnswer", () => {
  it("does not deepen a short simple question", () => {
    expect(suggestDeepAnswer("What is 2 + 2?")).toBe(false);
  });

  it("deepens planning language", () => {
    expect(suggestDeepAnswer("Give me a step-by-step plan")).toBe(true);
    expect(suggestDeepAnswer("Compare the trade-offs of both options")).toBe(true);
    expect(suggestDeepAnswer("Debug this production error")).toBe(true);
  });

  it("deepens long messages", () => {
    expect(suggestDeepAnswer("a".repeat(281))).toBe(true);
  });
});
