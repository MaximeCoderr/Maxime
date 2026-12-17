import { describe, expect, it } from "vitest";
import { buildMockResponse } from "@/lib/ai/providers/mock-content";
import { ROUTINE_LIBRARY, getRoutine, routineDuration } from "@/lib/routines";

describe("buildMockResponse", () => {
  it("answers every mode with useful structure", () => {
    const responses = {
      general: buildMockResponse({ mode: "general", message: "Help me plan my day", deep: false }),
      code: buildMockResponse({ mode: "code", message: "Fix my TypeScript build", deep: false }),
      cook: buildMockResponse({ mode: "cook", message: "I have rice and eggs", deep: false }),
      earn: buildMockResponse({ mode: "earn", message: "I want a side income", deep: false }),
      life: buildMockResponse({ mode: "life", message: "Plan my week", deep: false }),
      move: buildMockResponse({ mode: "move", message: "A gentle stretch routine", deep: false }),
    };

    for (const [mode, response] of Object.entries(responses)) {
      expect(response.length, mode).toBeGreaterThan(200);
      expect(response, mode).toMatch(/##|###/);
    }

    expect(responses.code).toContain("```ts");
    expect(responses.cook).toContain("| Ingredient |");
    expect(responses.cook).toContain("Food safety");
    expect(responses.earn).toContain("30-day");
    expect(responses.move).toContain("Not medical advice");
  });

  it("uses language-appropriate samples", () => {
    const hindi = buildMockResponse({
      mode: "general",
      message: "मुझे अपना हफ्ता योजना बनाने में मदद करें",
      deep: false,
    });
    expect(hindi).toMatch(/[\u0900-\u097F]/);
    expect(hindi).toContain("आपका सवाल");

    const hindiMove = buildMockResponse({
      mode: "move",
      message: "मुझे सांस का व्यायाम चाहिए",
      deep: false,
    });
    expect(hindiMove).toMatch(/[\u0900-\u097F]/);
  });

  it("offers breathing guidance for relaxation requests", () => {
    const response = buildMockResponse({
      mode: "move",
      message: "I'm stressed and want a breathing exercise",
      deep: false,
    });
    expect(response).toContain("5-minute calm break");
    expect(response).toContain("Box breathing");
  });

  it("adds deeper sections only for deep answers", () => {
    const shallow = buildMockResponse({ mode: "life", message: "Plan my week", deep: false });
    const deep = buildMockResponse({ mode: "life", message: "Plan my week", deep: true });
    expect(shallow).not.toContain("If the week is already full");
    expect(deep).toContain("If the week is already full");
  });

  it("truncates echoed user input", () => {
    const response = buildMockResponse({
      mode: "general",
      message: "x".repeat(1000),
      deep: false,
    });
    expect(response.length).toBeLessThan(2500);
  });
});

describe("routine library", () => {
  it("has unique routines with valid steps", () => {
    const ids = new Set(ROUTINE_LIBRARY.map((routine) => routine.id));
    expect(ids.size).toBe(ROUTINE_LIBRARY.length);
    expect(ROUTINE_LIBRARY.length).toBeGreaterThanOrEqual(4);

    for (const routine of ROUTINE_LIBRARY) {
      expect(routine.title).toBeTruthy();
      expect(routine.steps.length).toBeGreaterThan(0);
      expect(routineDuration(routine)).toBeGreaterThan(60);
      expect(new Set(routine.steps.map((step) => step.label)).size).toBe(routine.steps.length);
      for (const step of routine.steps) {
        expect(step.seconds).toBeGreaterThan(0);
        expect(step.cue.length).toBeGreaterThan(10);
      }
    }
  });

  it("finds routines by id", () => {
    expect(getRoutine("desk-reset")?.title).toBe("Desk reset");
    expect(getRoutine("does-not-exist")).toBeUndefined();
  });
});
