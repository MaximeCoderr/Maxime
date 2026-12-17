import type { Page } from "@playwright/test";

export const TEST_PASSWORD = "LifePilot-E2E-2026!";

/**
 * Wait until React has hydrated the page's main content. Server-rendered
 * buttons look ready before their click handlers are attached, so clicking too
 * early silently does nothing. React tags host nodes with an internal fiber key
 * when it hydrates them. Scoping the check to <main> avoids treating an
 * already-hydrated sidebar as proof that the page body is interactive.
 */
export async function waitForHydration(page: Page) {
  await page.waitForFunction(
    () => {
      const root = document.querySelector("main") ?? document.body;
      const nodes = Array.from(root.querySelectorAll("button, input, textarea"));
      return nodes.some((node) =>
        Object.keys(node).some((key) => key.startsWith("__reactFiber$")),
      );
    },
    undefined,
    { timeout: 30_000 },
  );
}

/** Clerk development instances accept any address containing +clerk_test with code 424242. */
export function uniqueTestEmail() {
  const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  return `lifepilot.e2e.${stamp}+clerk_test@example.com`;
}
