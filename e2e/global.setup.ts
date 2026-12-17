import { clerk, clerkSetup, setupClerkTestingToken } from "@clerk/testing/playwright";
import { expect, test as setup } from "@playwright/test";
import { TEST_PASSWORD, uniqueTestEmail } from "./helpers";

const authFile = "e2e/.auth/user.json";

setup("create an authenticated Clerk session", async ({ page }) => {
  setup.setTimeout(180_000);

  await clerkSetup();

  const email = process.env.E2E_CLERK_USER_EMAIL ?? uniqueTestEmail();

  // Register the testing token before the Clerk client talks to the Frontend
  // API. It appends the token and captcha bypass to sign-up requests.
  await setupClerkTestingToken({ page });

  await page.goto("/sign-up");

  const emailInput = page.locator('input[name="emailAddress"], input[type="email"]').first();
  const passwordInput = page.locator('input[name="password"], input[type="password"]').first();
  const continueButton = page.getByRole("button", { name: /^Continue$/ });
  const codeInput = page.getByRole("textbox", { name: /verification code/i }).first();

  await emailInput.waitFor({ state: "visible", timeout: 45_000 });

  // Clerk re-renders its form once the browser client finishes loading, which
  // clears values typed too early. Wait for hydration before typing.
  await clerk.loaded({ page });

  let needsCode = false;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt > 0) {
      // Start from a clean page if the form reset under us.
      await page.goto("/sign-up");
      await emailInput.waitFor({ state: "visible", timeout: 45_000 });
      await clerk.loaded({ page });
    }

    await emailInput.fill(email);
    await passwordInput.fill(TEST_PASSWORD);
    await expect(emailInput).toHaveValue(email);
    await expect(passwordInput).toHaveValue(TEST_PASSWORD);

    await continueButton.click();

    needsCode = await codeInput
      .waitFor({ state: "visible", timeout: 15_000 })
      .then(() => true)
      .catch(() => false);

    // Sign-up can either advance to the code step or go straight to the app.
    if (needsCode || !new URL(page.url()).pathname.startsWith("/sign-up")) break;
  }

  if (!needsCode && new URL(page.url()).pathname.startsWith("/sign-up")) {
    throw new Error(`Sign-up did not advance past the form for ${email}.`);
  }

  if (needsCode) {
    await codeInput.fill("424242");
    await continueButton.click();

    // Headless environments sometimes miss the initial code send. If Clerk
    // reports that, request a new code and try once more.
    const notSent = page.getByText(/need to send a verification code/i);
    if (await notSent.isVisible({ timeout: 3_000 }).catch(() => false)) {
      const resend = page.getByRole("button", { name: /Resend/i }).first();
      await expect(resend).toBeEnabled({ timeout: 35_000 });
      await resend.click();
      await page.waitForTimeout(2_000);
      await codeInput.fill("424242");
      await continueButton.click();
    }
  }

  await page.waitForURL("**/chat", { timeout: 90_000 });
  await page
    .getByRole("heading", { name: /What can I help with/i })
    .waitFor({ state: "visible", timeout: 45_000 })
    .catch(() => null);

  // Make sure the server sees the new session before saving storage state;
  // otherwise the first API call can race the Clerk cookie handshake.
  let profileStatus = 0;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    profileStatus = await page.evaluate(async () => {
      const response = await fetch("/api/profile", { cache: "no-store" });
      return response.status;
    });
    if (profileStatus === 200) break;
    await page.waitForTimeout(1_000);
    await page.reload();
    await page.waitForTimeout(1_000);
  }
  if (profileStatus !== 200) {
    throw new Error(`Authenticated session was not ready (profile status ${profileStatus}).`);
  }

  await page.context().storageState({ path: authFile });
});
