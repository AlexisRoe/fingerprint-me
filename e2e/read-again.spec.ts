import { expect, test } from "@playwright/test";

test.use({ locale: "en-US" });

/** How often "Read again" is clicked: enough to fill the default 250-entry Resource Timing list. */
const READINGS = 5;

/** Well under `CSS_PROBE_TIMEOUT_MS` (2000 ms): the probe must stop waiting once its hits are in. */
const PROBE_FINISHES_WITHIN_MS = 1500;

test("every reading in a page sees its own requests, however often it is read again (#38)", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".fpm-id-card__id")).toHaveText(/^[0-9a-f]{4} /, { timeout: 15_000 });
  await page.waitForLoadState("networkidle");
  const again = page.getByRole("contentinfo").getByRole("button", { name: "Read again" });

  for (let reading = 1; reading <= READINGS; reading += 1) {
    const probeResult = page.waitForResponse((response) =>
      /\/api\/css\/[^/]+\/result$/.test(new URL(response.url()).pathname),
    );
    const started = Date.now();
    await again.click();
    await probeResult;
    expect(Date.now() - started, `reading ${reading}: probe wait`).toBeLessThan(
      PROBE_FINISHES_WITHIN_MS,
    );
    await page.waitForLoadState("networkidle");

    const infoEntries = await page.evaluate(
      () =>
        performance
          .getEntriesByType("resource")
          .filter((entry) => new URL(entry.name).pathname === "/api/info").length,
    );
    expect(infoEntries, `reading ${reading}: /api/info timing entries`).toBe(1);
  }
});
