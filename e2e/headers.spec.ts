import { expect, type Page, test } from "@playwright/test";
import { BLOCKED_BROWSER_FEATURES } from "../src/app/config/deployment.config";

/** The features `Permissions-Policy` blocks, for lookups by any name the browser reports. */
const BLOCKED: ReadonlySet<string> = new Set(BLOCKED_BROWSER_FEATURES);

/** What Chromium writes to the console when the page breaks a policy of its headers. */
const VIOLATION = /content security policy|permissions[- ]policy|trusted ?(types|script|html)/i;

/**
 * Chromium's note that it skips a feature name it does not know. Which names it knows depends on the
 * platform (`bluetooth` is unknown on Linux), and nothing the page did broke a policy.
 */
const UNKNOWN_FEATURE = /^Error with Permissions-Policy header: Unrecognized feature: '[\w-]+'\.$/;

/** Collects every console message about a broken policy, whatever its level, from now on. */
function collectViolations(page: Page): string[] {
  const violations: string[] = [];
  page.on("console", (message) => {
    const text = message.text();
    if (VIOLATION.test(text) && !UNKNOWN_FEATURE.test(text)) violations.push(text);
  });
  page.on("pageerror", (error) => {
    if (VIOLATION.test(error.message)) violations.push(error.message);
  });
  return violations;
}

/** Opens the page and waits until the browser has been read. */
async function open(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("browser-id")).toHaveText(/^[0-9a-f]{4} /, { timeout: 15_000 });
  await page.waitForLoadState("networkidle");
}

test.use({ locale: "en-US" });

test("breaks no policy while the visitor reads, tests the GPU, reads again and switches language", async ({
  page,
}) => {
  const violations = collectViolations(page);
  await open(page);

  await page.getByRole("button", { name: "Run GPU test" }).click();
  await expect(page.getByRole("button", { name: "Run the GPU test again" })).toBeVisible({
    timeout: 10_000,
  });
  await page.getByRole("contentinfo").getByRole("button", { name: "Read again" }).click();
  await expect(page.getByText("Read again: your ID did not change.")).toBeVisible({
    timeout: 15_000,
  });
  await page.getByRole("button", { name: "Language: English" }).click();
  await page.getByRole("menuitemradio", { name: "Deutsch" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");

  expect(violations).toEqual([]);
});

test("stops and reports an injected script, worker and foreign image", async ({ page }) => {
  const violations = collectViolations(page);
  await open(page);

  const outcome = await page.evaluate(async () => {
    const picture = document.createElement("img");
    picture.src = "https://example.com/pixel.png";
    const image = new Promise<string>((resolve) => {
      picture.onload = () => resolve("loaded");
      picture.onerror = () => resolve("blocked");
    });
    const attempt = (run: () => unknown) => {
      try {
        run();
        return "ran";
      } catch {
        return "blocked";
      }
    };
    // From a timer: Playwright lifts the block on eval for the code it runs itself.
    const code = new Promise<string>((resolve) => {
      setTimeout(() => resolve(attempt(() => new Function("return 1")())), 0);
    });
    return {
      html: attempt(() => {
        document.createElement("div").innerHTML = "<img src=x onerror=alert(1)>";
      }),
      code: await code,
      image: await image,
    };
  });
  const worker = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const script = document.querySelector<HTMLScriptElement>("script[src]")?.src ?? "";
        try {
          const started = new Worker(script, { type: "module" });
          started.onerror = () => resolve("blocked");
          setTimeout(() => resolve("started"), 2_000);
        } catch {
          resolve("blocked");
        }
      }),
  );

  expect(outcome).toEqual({
    html: "blocked",
    code: "blocked",
    image: "blocked",
  });
  expect(worker).toBe("blocked");
  expect(violations.some((text) => text.includes("worker-src 'none'"))).toBe(true);
  expect(violations.some((text) => text.includes("img-src 'self'"))).toBe(true);
});

test("lets no script use a blocked browser feature, but keeps those the signals read", async ({
  page,
}) => {
  await open(page);

  const allowed = await page.evaluate(() =>
    (
      document as Document & { featurePolicy: { allowedFeatures: () => string[] } }
    ).featurePolicy.allowedFeatures(),
  );

  expect(allowed.filter((feature) => BLOCKED.has(feature))).toEqual([]);
  expect(allowed).toEqual(
    expect.arrayContaining(["encrypted-media", "midi", "clipboard-write", "ch-ua-model"]),
  );
});

test("copies the report to the clipboard under the strict headers", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  const id = await page.getByTestId("browser-id").textContent();

  await page.getByRole("contentinfo").getByRole("button", { name: "Copy my report" }).click();

  await expect(page.getByText(/^Report copied:/)).toBeVisible();
  const report = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  expect(report.generator).toBe("minerva-fingerprint-me");
  expect(report.browserId).toBe(id?.replaceAll(" ", ""));
  expect(report.signals).toHaveLength(39);
  expect(report.checks).toHaveLength(12);
});
