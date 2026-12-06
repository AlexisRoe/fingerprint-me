import { expect, type Page, test } from "@playwright/test";

/** Collects console errors and uncaught exceptions, e.g. CSP or Trusted Types violations. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** The browser ID as the card shows it, once reading has finished. */
async function readId(page: Page): Promise<string> {
  const id = page.locator(".fpm-id-card__id");
  await expect(id).toHaveText(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/, { timeout: 15_000 });
  return (await id.textContent()) ?? "";
}

test.use({ locale: "en-US" });

test("reads the browser and shows an ID, bits and the browser without errors", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");

  await readId(page);
  await expect(page.locator(".fpm-id-card")).toHaveAttribute("aria-busy", "false");
  await expect(page.getByText(/^≈ \d+ bits$/)).toBeVisible();
  await expect(page.getByText(/^Chrom(e|ium) \d+ on /)).toBeVisible();
  expect(errors).toEqual([]);
});

test("gives the same ID after a reload, with nothing stored", async ({ page }) => {
  await page.goto("/");
  const first = await readId(page);

  await page.reload();
  const second = await readId(page);

  expect(second).toBe(first);
  const stored = await page.evaluate(() => Object.keys(localStorage));
  expect(stored.every((key) => !/fingerprint/i.test(key))).toBe(true);
});

test("finishes every signal: read, unsupported, blocked or failed, never stuck", async ({
  page,
}) => {
  await page.goto("/");
  await readId(page);
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await expect(explorer.getByText("reading…")).toHaveCount(0);
  const cards = explorer.locator(".fpm-signal-card");
  expect(await cards.count()).toBeGreaterThanOrEqual(31);
  await expect(explorer.getByText(/^\d+ cores/)).toBeVisible();
});

test("finds, filters and opens signals", async ({ page }) => {
  await page.goto("/");
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await explorer.getByRole("searchbox", { name: "Search signals" }).fill("zeit");
  await expect(explorer.getByText("Showing 1 of", { exact: false })).toBeVisible();
  const toggle = explorer.getByRole("button", { name: /^Time zone/ });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(explorer.getByRole("heading", { name: "How to block or avoid it" })).toBeVisible();

  await explorer.getByRole("button", { name: "Reset filters" }).first().click();
  await explorer
    .getByRole("group", { name: "Categories" })
    .getByRole("button", { name: /^Device/ })
    .click();
  await expect(explorer.getByRole("button", { name: /^Screen/ })).toBeVisible();
  await expect(explorer.getByRole("button", { name: /^Speech voices/ })).toHaveCount(0);
});

test("jumps from the hero to the signals", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("link", { name: /^Inspect all \d+ signals$/ }).click();

  await expect(page).toHaveURL(/#signals$/);
  await expect(page.getByRole("searchbox", { name: "Search signals" })).toBeInViewport();
});

test("asks its own server once and shows what it saw", async ({ page }) => {
  const infoRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/info") infoRequests.push(request.url());
  });
  await page.goto("/");
  await readId(page);
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await expect(explorer.getByText("reading…")).toHaveCount(0);
  expect(infoRequests).toHaveLength(1);
  const ipCard = explorer
    .locator(".fpm-signal-card")
    .filter({ has: page.getByRole("heading", { name: /^Internet address and provider/ }) });
  await expect(ipCard).toContainText("Server");
});

test("keeps working when its server fails, marking only the server signals", async ({ page }) => {
  const errors = collectErrors(page).filter((error) => !error.includes("500"));
  await page.route("**/api/info", (route) =>
    route.fulfill({
      status: 500,
      contentType: "application/json",
      body: '{"error":"internal_error"}',
    }),
  );
  await page.goto("/");
  await readId(page);
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await explorer
    .getByRole("group", { name: "Seen by" })
    .getByRole("button", { name: "Server" })
    .click();
  await expect(explorer.locator(".fpm-signal-card")).toHaveCount(4);
  await expect(explorer.getByText("could not be read")).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("draws with canvas, WebGL and audio in a real browser", async ({ page }) => {
  await page.goto("/");
  await readId(page);
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await expect(
    explorer.locator(".fpm-signal-card").filter({ hasText: "Canvas drawing" }),
  ).toContainText(/hash [0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}/);
  await expect(
    explorer.locator(".fpm-signal-card").filter({ hasText: "Audio processing" }),
  ).toContainText(/\d+\.\d+/);
  await expect(
    explorer.locator(".fpm-signal-card").filter({ hasText: "Installed fonts" }),
  ).toContainText(/\d+ of \d+ tested found/);
});

test("reads the WebGL 3D drawing and the browser window in a real browser", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto("/");
  await readId(page);
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await expect(
    explorer.locator(".fpm-signal-card").filter({ hasText: "WebGL 3D drawing" }),
  ).toContainText(/hash [0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}/);
  await expect(
    explorer.locator(".fpm-signal-card").filter({ hasText: "Browser window" }),
  ).toContainText("1024 × 700 page");
});

test("reads display settings with CSS alone, matching what the browser reports", async ({
  browser,
}) => {
  const context = await browser.newContext({ colorScheme: "dark", reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await readId(page);
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });
  const matches = await page.evaluate(() => ({
    dark: matchMedia("(prefers-color-scheme: dark)").matches,
    reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
  }));

  expect(matches).toEqual({ dark: true, reduce: true });
  await expect(
    explorer
      .locator(".fpm-signal-card")
      .filter({ has: page.getByRole("heading", { name: /^Dark mode and display/ }) }),
  ).toContainText("dark · reduced motion");
  await expect(
    explorer
      .locator(".fpm-signal-card")
      .filter({ has: page.getByRole("heading", { name: /^CSS feature support/ }) }),
  ).toContainText(/\d+ of \d+ new features/);
  await expect(page.locator(".fpm-css-probe")).toHaveCount(0);
  await context.close();
});

test("marks only the CSS-only signals when the probe stylesheet cannot load", async ({ page }) => {
  await page.route("**/api/css/**", (route) => route.abort());
  await page.goto("/");
  await readId(page);
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await explorer
    .getByRole("group", { name: "Seen by" })
    .getByRole("button", { name: "CSS only" })
    .click();
  await expect(explorer.locator(".fpm-signal-card")).toHaveCount(2);
  await expect(explorer.getByText("could not be read")).toHaveCount(2);
});
