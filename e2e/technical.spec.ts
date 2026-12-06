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

test.use({ locale: "en-US" });

test("shows every detected font and the value's hash under 'All data received'", async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.locator(".fpm-id-card")).toHaveAttribute("aria-busy", "false", {
    timeout: 15_000,
  });
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await explorer.getByRole("button", { name: /^Installed fonts/ }).click();
  const card = explorer.locator("article", {
    has: page.getByRole("button", { name: /^Installed fonts/ }),
  });
  const allData = card.getByRole("button", { name: /All data received/ });
  await expect(allData).toHaveAttribute("aria-expanded", "false");

  await allData.click();

  await expect(allData).toHaveAttribute("aria-expanded", "true");
  const panel = page.locator(`#${await allData.getAttribute("aria-controls")}`);
  await expect(panel).toBeVisible();
  await expect(panel.getByText(/^\d+ items?$/)).toBeVisible();
  await expect(panel.getByText(/^[0-9a-f]{64}$/)).toBeVisible();
  await expect(panel.getByText("Counts towards your browser ID")).toBeVisible();
  expect(errors).toEqual([]);
});

test("links each opened signal to its specification, safely", async ({ page }) => {
  await page.goto("/");
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });

  await explorer.getByRole("button", { name: /^Installed fonts/ }).click();
  const technical = explorer.getByRole("region", { name: "Technical details" });

  await expect(technical.getByText("How it is read")).toBeVisible();
  const spec = technical.getByRole("link", { name: "CSS Fonts Module Level 4" });
  await expect(spec).toHaveAttribute("href", "https://www.w3.org/TR/css-fonts-4/");
  await expect(spec).toHaveAttribute("rel", "noopener noreferrer");
  await expect(spec).toHaveAttribute("target", "_blank");
});

test("ends with 'Under the hood' and 'Further reading', reachable from the header", async ({
  page,
}) => {
  await page.goto("/");

  const headings = await page.getByRole("heading", { level: 2 }).allTextContents();
  expect(headings.slice(-2)).toEqual(["Under the hood", "Further reading"]);

  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("link", { name: "Under the hood" })
    .click();
  await expect(page).toHaveURL(/#technical$/);
  const underTheHood = page.getByRole("region", { name: "Under the hood" });
  await expect(underTheHood).toBeInViewport();
  await expect(
    underTheHood.getByRole("link", { name: "src/app/trusted-types.ts" }),
  ).toHaveAttribute(
    "href",
    /^https:\/\/github\.com\/AlexisRoe\/fingerprint-me\/blob\/([0-9a-f]{7}|main)\/src\/app\/trusted-types\.ts$/,
  );

  const reading = page.getByRole("region", { name: "Further reading" });
  await expect(
    reading.getByRole("link", { name: "How Unique Is Your Web Browser?" }),
  ).toHaveAttribute("rel", "noopener noreferrer");
  await expect(reading.getByText(/^Added December \d{1,2}, \d{4}$/).first()).toBeVisible();
});

test("links the footer's build hash to its commit on GitHub", async ({ page }) => {
  await page.goto("/");

  const commit = page.getByRole("contentinfo").getByRole("link", { name: /^[0-9a-f]{7}$/ });
  await expect(commit).toHaveAttribute(
    "href",
    /^https:\/\/github\.com\/AlexisRoe\/fingerprint-me\/commit\/[0-9a-f]{7}$/,
  );
  await expect(commit).toHaveAttribute("rel", "noopener noreferrer");
});
