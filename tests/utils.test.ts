import { describe, expect, it } from "vitest";
import {
  estimateTokens,
  formatDuration,
  formatUsd,
  stripMarkdownForSpeech,
  titleFromMessage,
  truncate,
} from "@/lib/utils";

describe("estimateTokens", () => {
  it("never returns zero", () => {
    expect(estimateTokens("")).toBe(1);
    expect(estimateTokens("   ")).toBe(1);
  });

  it("approximates four characters per token", () => {
    expect(estimateTokens("12345678")).toBe(2);
    expect(estimateTokens("a".repeat(401))).toBe(101);
  });
});

describe("truncate", () => {
  it("keeps short text intact and collapses whitespace", () => {
    expect(truncate("  hello   world  ")).toBe("hello world");
  });

  it("adds an ellipsis and respects the maximum length", () => {
    const result = truncate("hello world again", 8);
    expect(result.length).toBeLessThanOrEqual(8);
    expect(result.endsWith("…")).toBe(true);
  });
});

describe("titleFromMessage", () => {
  it("uses the first non-empty line without markdown marks", () => {
    expect(titleFromMessage("## Fix my build\n\nSteps here")).toBe("Fix my build");
    expect(titleFromMessage("1. Debug the failing test")).toBe("Debug the failing test");
  });

  it("falls back to a placeholder for empty input", () => {
    expect(titleFromMessage("   ")).toBe("New conversation");
  });
});

describe("format helpers", () => {
  it("formats durations", () => {
    expect(formatDuration(0)).toBe("0s");
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(300)).toBe("5 min");
    expect(formatDuration(125)).toBe("2:05");
  });

  it("formats small costs without rounding to zero", () => {
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(0.004)).toBe("<$0.01");
    expect(formatUsd(1.234)).toBe("$1.23");
    expect(formatUsd(Number.NaN)).toBe("$0.00");
  });
});

describe("stripMarkdownForSpeech", () => {
  it("removes code fences, headings, and list markers", () => {
    const text = stripMarkdownForSpeech(
      "## Title\n\n- First item\n- Second item\n\n```js\nconsole.log('x')\n```\n\n[link](https://example.com) and `inline`.",
    );
    expect(text).not.toContain("```");
    expect(text).not.toContain("##");
    expect(text).not.toContain("- ");
    expect(text).toContain("Code example omitted.");
    expect(text).toContain("link");
    expect(text).toContain("inline");
  });
});
