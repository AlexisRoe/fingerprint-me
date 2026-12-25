import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

/** The version in `package.json`, which the served build must show. */
const PACKAGE_VERSION = (
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as {
    version: string;
  }
).version;

/** The main heading in each language. */
const TITLES = {
  en: "This is what your browser tells every website you visit",
  de: "Das verrät dein Browser jeder Website, die du besuchst",
  es: "Esto es lo que tu navegador cuenta a cada web que visitas",
} as const;

/** Viewports the layout must work on, named by device class. */
const VIEWPORTS = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
  { name: "wide", width: 1440, height: 900 },
  { name: "extra-wide", width: 1920, height: 1080 },
] as const;

/** Collects console errors and uncaught exceptions, e.g. CSP or Trusted Types violations. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test.use({ locale: "en-US" });

test("loads under the production Content Security Policy without errors", async ({ page }) => {
  const errors = collectErrors(page);

  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: TITLES.en })).toBeVisible();
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute("content");
  expect(csp).toContain("require-trusted-types-for 'script'");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(errors).toEqual([]);
});

test("shows which build is served: build date, commit and version, centred in the footer", async ({
  page,
}) => {
  await page.goto("/");

  const build = page.getByTestId("build-line");
  await expect(build).toHaveText(
    new RegExp(
      `^Built \\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2} UTC \\([0-9a-f]{7}\\) · v${PACKAGE_VERSION.replaceAll(".", "\\.")}$`,
    ),
  );
  await expect(build).toHaveCSS("text-align", "center");
});

test("ends the page with centred report buttons, the build line and the disclaimer 1rem above the bottom", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  const build = footer.getByTestId("build-line");
  const copy = footer.getByRole("button", { name: "Copy my report" });
  const again = footer.getByRole("button", { name: "Read again" });

  // The page still grows while readings arrive, so it is measured once they are all there.
  await expect(page.getByTestId("id-card")).toHaveAttribute("aria-busy", "false", {
    timeout: 15_000,
  });
  // The notes live in the closed disclaimer, not on the page.
  await expect(footer.getByText(/Nothing about you is stored/)).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  const footerBox = await footer.boundingBox();
  const buildBox = await build.boundingBox();
  const copyBox = await copy.boundingBox();
  const againBox = await again.boundingBox();
  const disclaimerBox = await footer
    .getByRole("button", { name: "Disclaimer", exact: true })
    .boundingBox();
  if (!footerBox || !buildBox || !copyBox || !againBox || !disclaimerBox) {
    throw new Error("footer not laid out");
  }

  // The footer is the end of the page.
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  const scrollY = await page.evaluate(() => window.scrollY);
  expect(Math.round(scrollY + footerBox.y + footerBox.height)).toBe(pageHeight);
  // The disclaimer is the line right under the build line, the last one, 1rem (16px) above the bottom.
  expect(disclaimerBox.y).toBeGreaterThanOrEqual(buildBox.y + buildBox.height);
  expect(
    Math.round(footerBox.y + footerBox.height - (disclaimerBox.y + disclaimerBox.height)),
  ).toBe(16);
  // Well apart from the buttons above it.
  expect(buildBox.y - (copyBox.y + copyBox.height)).toBeGreaterThanOrEqual(48);
  // The two buttons are centred in the footer.
  const buttonsCentre = (copyBox.x + againBox.x + againBox.width) / 2;
  expect(Math.abs(buttonsCentre - (footerBox.x + footerBox.width / 2))).toBeLessThan(2);
});

test("serves both fonts from its own origin under the CSP", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");

  // The mono font is only used for values that later sections show, so load it explicitly.
  const loadedFaces = await page.evaluate(async () => {
    const families = ["Inter", "Roboto Mono"];
    const faces = await Promise.all(
      families.map((family) => document.fonts.load(`600 16px "${family}"`)),
    );
    return faces.map((list) => list.length);
  });

  expect(loadedFaces.every((count) => count > 0)).toBe(true);
  expect(errors).toEqual([]);
});

for (const viewport of VIEWPORTS) {
  test(`fits the ${viewport.name} screen without sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: TITLES.en })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("reaches the sections through a menu and switches language", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("navigation", { name: "Sections" })).toBeHidden();
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("link", { name: "Protect yourself" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page).toHaveURL(/#protect$/);
    await expect(
      page.getByRole("heading", { level: 2, name: "Ways to avoid it, from extreme to light" }),
    ).toBeInViewport();
    await page.getByRole("button", { name: "Language: English" }).click();
    await page.getByRole("menuitemradio", { name: "Deutsch" }).click();

    await expect(page.getByRole("heading", { level: 1, name: TITLES.de })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.getByRole("button", { name: "Sprache: Deutsch" })).toBeVisible();
  });
});

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the section links and switches language through the language menu", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("navigation", { name: "Sections" })).toBeVisible();
    await expect(page.getByRole("button", { name: "ES", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Language: English" }).click();
    await page.getByRole("menuitemradio", { name: "Español" }).click();

    await expect(page.getByRole("heading", { level: 1, name: TITLES.es })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("jumps to a section from the navigation", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("link", { name: "Protect yourself" }).click();

    await expect(page).toHaveURL(/#protect$/);
    await expect(
      page.getByRole("heading", { level: 2, name: "Ways to avoid it, from extreme to light" }),
    ).toBeInViewport();
  });
});

test("remembers the picked language after a reload", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  await page.getByRole("button", { name: "Language: English" }).click();
  await page.getByRole("menuitemradio", { name: "Deutsch" }).click();
  await page.reload();

  await expect(page.getByRole("heading", { level: 1, name: TITLES.de })).toBeVisible();
});

test.describe("for a Spanish-speaking browser", () => {
  test.use({ locale: "es-ES" });

  test("speaks Spanish on the first visit", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: TITLES.es })).toBeVisible();
  });
});

test("covers the first load with the fingerprint being drawn, then shows the finished ID", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto("/");

  const overlay = page.getByRole("status").filter({ hasText: "Reading your browser…" });
  await expect(overlay).toBeVisible();
  await expect(overlay.getByRole("img", { name: "drawn from your ID" })).toBeVisible();

  await expect(overlay).toBeHidden({ timeout: 10_000 });
  await expect(page.getByTestId("browser-id")).toHaveText(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/);
  // The ridge animation sets its delay through inline style; the CSP must allow it.
  expect(errors).toEqual([]);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("still covers the first load, then removes the overlay", async ({ page }) => {
    await page.goto("/");

    const overlay = page.getByRole("status").filter({ hasText: "Reading your browser…" });
    await expect(overlay).toBeVisible();
    await expect(overlay).toBeHidden({ timeout: 10_000 });
    await expect(page.getByRole("heading", { level: 1, name: TITLES.en })).toBeVisible();
  });
});

test("opens the disclaimer above its link, fully on screen", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  const trigger = footer.getByRole("button", { name: "Disclaimer", exact: true });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  await trigger.click();

  const popover = page.getByRole("dialog", { name: "Disclaimer" });
  await expect(popover).toBeVisible();
  await expect(popover).toContainText("Nothing about you is stored");
  await expect(popover).toContainText("stun.cloudflare.com");
  await expect(popover).toBeInViewport({ ratio: 1 });
  const popoverBox = await popover.boundingBox();
  const triggerBox = await trigger.boundingBox();
  if (!popoverBox || !triggerBox) throw new Error("disclaimer not laid out");
  expect(popoverBox.y + popoverBox.height).toBeLessThanOrEqual(triggerBox.y);

  const close = popover.getByRole("button", { name: "Close disclaimer" });
  const closeBox = await close.boundingBox();
  if (!closeBox) throw new Error("close button not laid out");
  // The × sits in the popover's top right corner.
  expect(closeBox.x + closeBox.width).toBeGreaterThan(popoverBox.x + popoverBox.width - 24);
  expect(closeBox.y).toBeLessThan(popoverBox.y + 24);
  await close.click();
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(trigger).toBeFocused();
});
