import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  test("landing page explains the six modes", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Life is a lot/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /A calmer place to start/i })).toBeVisible();

    for (const mode of ["General", "Code", "Cook", "Earn", "Life", "Move & Relax"]) {
      await expect(page.getByText(mode, { exact: true }).first()).toBeVisible();
    }
  });

  test("privacy policy is published", async ({ page }) => {
    const response = await page.goto("/privacy");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /Your data, in plain language/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Retention and deletion" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your choices" })).toBeVisible();
  });

  test("terms of service are published", async ({ page }) => {
    const response = await page.goto("/terms");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /The rules of the road/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /2\. Not professional advice/i })).toBeVisible();
    await expect(page.getByText(/Not medical advice/i).first()).toBeVisible();
  });

  test("protected pages redirect to sign in", async ({ page }) => {
    await page.goto("/chat");
    await page.waitForURL(/\/sign-in/);
    await expect(page.getByRole("button", { name: /Continue with Google/i })).toBeVisible();
  });

  test("unknown routes show the friendly 404", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /This page took a different path/i })).toBeVisible();
  });

  test("health endpoint reports a healthy database", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toContain("no-store");

    const body = (await response.json()) as {
      status: string;
      database: string;
      ai: { provider: string; demo: boolean };
    };
    expect(body.status).toBe("ok");
    expect(body.database).toBe("ok");
    expect(typeof body.ai.provider).toBe("string");
    expect(typeof body.ai.demo).toBe("boolean");
  });

  test("theme toggle applies dark mode", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Dark", exact: true }).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});
