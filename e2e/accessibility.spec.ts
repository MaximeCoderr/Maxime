import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  { path: "/", name: "landing" },
  { path: "/chat", name: "chat" },
  { path: "/move", name: "move" },
  { path: "/settings", name: "settings" },
];

for (const { path, name } of PAGES) {
  test(`${name} page has no critical accessibility violations`, async ({ page }) => {
    await page.goto(path);
    await page.waitForTimeout(800);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .disableRules(["color-contrast"])
      .analyze();

    const serious = results.violations.filter(
      (violation) => violation.impact === "critical" || violation.impact === "serious",
    );

    expect(
      serious.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.length,
      })),
    ).toEqual([]);
  });
}
