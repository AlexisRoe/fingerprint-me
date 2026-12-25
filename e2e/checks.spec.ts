import { expect, type Page, test } from "@playwright/test";

test.use({ locale: "en-US", timezoneId: "Europe/Berlin" });

/** Waits until the browser has been read and returns the shown ID. */
async function readId(page: Page): Promise<string> {
  const id = page.getByTestId("browser-id");
  await expect(id).toHaveText(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/, { timeout: 15_000 });
  return (await id.textContent()) ?? "";
}

test("compares the browser with what the server saw, in twelve checks", async ({ page }) => {
  await page.goto("/");
  await readId(page);
  const section = page.getByRole("region", { name: "Does your browser tell a consistent story?" });

  await expect(section.getByRole("listitem")).toHaveCount(12);
  await expect(section.getByText(/^\d+ of 12 checks consistent$/)).toBeVisible();
  const userAgent = section
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "Browser description: server vs. script" }) });
  await expect(userAgent).toContainText("Consistent");
  const language = section
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "Language sent vs. language reported" }) });
  await expect(language).toContainText("Consistent");
});

test("finds a user agent switcher that changes only what servers see", async ({ browser }) => {
  const context = await browser.newContext({
    locale: "en-US",
    extraHTTPHeaders: {
      "user-agent": "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0",
    },
  });
  const page = await context.newPage();
  await page.goto("/");
  await readId(page);
  const section = page.getByRole("region", { name: "Does your browser tell a consistent story?" });

  await expect(
    section.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: "Browser description: server vs. script" }),
    }),
  ).toContainText("a user agent switcher is at work");
  await context.close();
});

test("finds no patched functions in an untouched browser", async ({ page }) => {
  await page.goto("/");
  await readId(page);
  const section = page.getByRole("region", { name: "Does your browser tell a consistent story?" });

  const tampering = section.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: "Patched browser functions" }),
  });
  await expect(tampering).toContainText("Consistent");
  await expect(tampering).toContainText(/All \d+ checked browser functions are the browser's own/);
});

test("spots a spoofing script that patches navigator.hardwareConcurrency", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "hardwareConcurrency", {
      get: function hardwareConcurrency() {
        return 4;
      },
      configurable: true,
    });
  });
  await page.goto("/");
  await readId(page);
  const section = page.getByRole("region", { name: "Does your browser tell a consistent story?" });

  const tampering = section.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: "Patched browser functions" }),
  });
  await expect(tampering).toContainText("Mismatch");
  await expect(tampering).toContainText("Navigator.hardwareConcurrency");
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });
  await expect(
    explorer.getByTestId("signal-card").filter({ hasText: "Patched browser functions" }),
  ).toContainText(/1 of \d+ checked functions looks patched/);
});

test("copies the report to the clipboard as JSON, only on click", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const id = await readId(page);

  await page.getByRole("button", { name: "Copy my report" }).click();

  await expect(
    page.getByRole("region", { name: "Notifications" }).getByText(/^Report copied/),
  ).toBeVisible();
  const report = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(report.browserId).toBe(id.replaceAll(" ", ""));
  expect(report.signals.length).toBeGreaterThanOrEqual(31);
  expect(report.checks).toHaveLength(12);
  expect(report.server).not.toBeNull();
});

test("reads again and keeps the same ID", async ({ page }) => {
  await page.goto("/");
  const first = await readId(page);

  await page.getByRole("button", { name: "Read again" }).click();

  await expect(page.getByText("Read again: your ID did not change.")).toBeVisible({
    timeout: 15_000,
  });
  expect(await readId(page)).toBe(first);
});
