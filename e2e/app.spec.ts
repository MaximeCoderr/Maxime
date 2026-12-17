import { expect, test } from "@playwright/test";
import { waitForHydration } from "./helpers";

test.describe("authenticated app", () => {
  test("streams a demo answer and saves helpful feedback", async ({ page }) => {
    await page.goto("/chat");
    await waitForHydration(page);
    await page.getByRole("button", { name: /Help me plan my week so it feels realistic/i }).click();

    await expect(page.getByRole("heading", { name: "A calm, practical plan" })).toBeVisible({
      timeout: 45_000,
    });
    await expect(page.getByText(/Demo mode/i).first()).toBeVisible();

    await page.getByRole("button", { name: "Helpful response", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Helpful response", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("answers a coding request with a code block", async ({ page }) => {
    await page.goto("/chat");
    await waitForHydration(page);
    await page.getByRole("button", { name: /^Code\b/ }).first().click();

    await page
      .getByRole("textbox", { name: "Message LifePilot" })
      .fill("Debug this TypeScript error in my React component");
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.locator("pre code").first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole("button", { name: "Copy code" }).first()).toBeVisible();
  });

  test("finds a conversation through history search", async ({ page }) => {
    const marker = `zebra${Date.now().toString().slice(-6)}`;

    await page.goto("/chat");
    await waitForHydration(page);
    await page
      .getByRole("textbox", { name: "Message LifePilot" })
      .fill(`Plan my week around project ${marker}`);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("heading", { name: "A calm, practical plan" })).toBeVisible({
      timeout: 45_000,
    });

    await page.getByRole("textbox", { name: "Search conversations" }).fill(marker);
    await expect(page.getByRole("link", { name: new RegExp(marker, "i") })).toBeVisible({
      timeout: 15_000,
    });
  });

  test("renames a conversation from the sidebar", async ({ page }) => {
    const marker = `rename${Date.now().toString().slice(-6)}`;

    await page.goto("/chat");
    await waitForHydration(page);
    await page
      .getByRole("textbox", { name: "Message LifePilot" })
      .fill(`Plan my week around project ${marker}`);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("heading", { name: "A calm, practical plan" })).toBeVisible({
      timeout: 45_000,
    });
    await expect(page.getByRole("button", { name: "Copy reply" }).first()).toBeVisible({
      timeout: 45_000,
    });

    await page
      .getByRole("link", { name: new RegExp(marker, "i") })
      .first()
      .hover();
    const renameButton = page.getByRole("button", { name: new RegExp(`Rename .*${marker}`, "i") });
    await expect(renameButton).toBeVisible({ timeout: 15_000 });
    await renameButton.click();

    const dialog = page.getByRole("dialog", { name: "Rename conversation" });
    const input = dialog.getByRole("textbox", { name: "Conversation title" });
    await expect(input).toHaveValue(new RegExp(marker, "i"));
    await input.fill(`Renamed ${marker}`);
    await dialog.getByRole("button", { name: "Save", exact: true }).click();

    await expect(
      page.getByRole("link", { name: new RegExp(`Renamed ${marker}`, "i") }),
    ).toBeVisible({ timeout: 15_000 });

    await page.reload();
    await expect(
      page.getByRole("link", { name: new RegExp(`Renamed ${marker}`, "i") }),
    ).toBeVisible({ timeout: 15_000 });
  });

  test("deletes a conversation from the sidebar", async ({ page }) => {
    const marker = `delete${Date.now().toString().slice(-6)}`;

    await page.goto("/chat");
    await waitForHydration(page);
    await page
      .getByRole("textbox", { name: "Message LifePilot" })
      .fill(`Plan my week around project ${marker}`);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("heading", { name: "A calm, practical plan" })).toBeVisible({
      timeout: 45_000,
    });
    await expect(page.getByRole("button", { name: "Copy reply" }).first()).toBeVisible({
      timeout: 45_000,
    });

    await page
      .getByRole("link", { name: new RegExp(marker, "i") })
      .first()
      .hover();
    await page.getByRole("button", { name: new RegExp(`Delete .*${marker}`, "i") }).click();

    const dialog = page.getByRole("dialog", { name: "Delete this conversation?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(dialog).toBeHidden({ timeout: 15_000 });

    await expect(page.getByRole("link", { name: new RegExp(marker, "i") })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("link", { name: new RegExp(marker, "i") })).toHaveCount(0);
  });

  test("saves profile settings and persists them after reload", async ({ page }) => {
    const name = `E2E ${Date.now().toString().slice(-5)}`;

    await page.goto("/settings");
    await waitForHydration(page);
    const nameInput = page.getByRole("textbox", { name: "Name" });
    await expect(nameInput).toBeVisible();
    await nameInput.fill(name);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Settings saved")).toBeVisible({ timeout: 15_000 });

    await page.reload();
    await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue(name);
  });

  test("runs the guided routine timer", async ({ page }) => {
    await page.goto("/move");
    await waitForHydration(page);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();

    await page.waitForTimeout(700);
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await expect(page.getByRole("button", { name: "Resume", exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Next step" }).click();
    await expect(page.getByRole("button", { name: /Neck turns/ })).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  test("exports account data as JSON", async ({ page }) => {
    await page.goto("/chat");
    await waitForHydration(page);
    const result = await page.evaluate(async () => {
      const response = await fetch("/api/account/export", { cache: "no-store" });
      return {
        status: response.status,
        contentType: response.headers.get("content-type"),
        body: await response.json().catch(() => null),
      };
    });

    expect(result.status).toBe(200);
    expect(result.contentType).toContain("application/json");
    expect(result.body?.profile).toBeTruthy();
    expect(Array.isArray(result.body?.conversations)).toBe(true);
    expect(result.body?.about).toMatch(/Image bytes are not included/i);
  });
});
