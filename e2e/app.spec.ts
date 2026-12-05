import { expect, test } from "@playwright/test";

test("loads under the production Content Security Policy without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "fingerprint-me" })).toBeVisible();
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute("content");
  expect(csp).toContain("require-trusted-types-for 'script'");
  expect(errors).toEqual([]);
});

test("remembers the show raw values choice after a reload", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("switch", { name: "Show raw values" });

  await toggle.check();
  await page.reload();

  await expect(page.getByRole("switch", { name: "Show raw values" })).toBeChecked();
});
