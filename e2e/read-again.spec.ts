import { expect, test } from "@playwright/test";

test.use({ locale: "en-US" });

/** How often "Read again" is clicked: enough to fill the default 250-entry Resource Timing list. */
const READINGS = 5;

/** Hit files a reading loads at least: one per feature test (44) plus the media answers. */
const MIN_HITS_PER_READING = 50;

test("every reading in a page sees its own requests, however often it is read again (#38, #37)", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".fpm-id-card__id")).toHaveText(/^[0-9a-f]{4} /, { timeout: 15_000 });
  await page.waitForLoadState("networkidle");
  const again = page.getByRole("contentinfo").getByRole("button", { name: "Read again" });
  const explorer = page.getByRole("region", { name: /signals, and where each one comes from/ });
  const cssFeatures = explorer
    .locator(".fpm-signal-card")
    .filter({ has: page.getByRole("heading", { name: /^CSS feature support/ }) });

  for (let reading = 1; reading <= READINGS; reading += 1) {
    const stylesheet = page.waitForResponse((response) =>
      /^\/api\/css\/[^/]+\/probe\.css$/.test(new URL(response.url()).pathname),
    );
    await again.click();
    const token = new URL((await stylesheet).url()).pathname.split("/")[3];
    await expect(page.locator(".fpm-css-probe")).toHaveCount(0);
    // The entry of a request appears once it has finished; /api/info waits for a reverse lookup.
    const seen = () =>
      page.evaluate(
        ({ current, minHits }) => {
          const urls = performance.getEntriesByType("resource").map((entry) => new URL(entry.name));
          return {
            info: urls.filter((url) => url.pathname === "/api/info").length,
            hits:
              urls.filter(
                (url) =>
                  url.pathname === "/css-probe/hit.gif" && url.searchParams.get("t") === current,
              ).length >= minHits,
          };
        },
        { current: token, minHits: MIN_HITS_PER_READING },
      );
    await expect
      .poll(seen, { message: `reading ${reading}: only this reading's /api/info, all its hits` })
      .toEqual({ info: 1, hits: true });
    await expect(cssFeatures, `reading ${reading}: CSS features read`).toContainText(
      /\d+ of \d+ new features/,
    );
  }
});
