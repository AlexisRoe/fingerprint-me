import { expect, type Page, test } from "@playwright/test";

/** The browser ID as the card shows it, once reading has finished. */
async function readId(page: Page): Promise<string> {
  const id = page.locator(".fpm-id-card__id");
  await expect(id).toHaveText(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/, { timeout: 15_000 });
  return (await id.textContent()) ?? "";
}

/** Runs the opt-in GPU test and returns how many requests the page sent meanwhile. */
async function runGpuTest(page: Page): Promise<number> {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.getByRole("button", { name: "Run GPU test" }).click();
  await expect(page.getByRole("button", { name: "Run the GPU test again" })).toBeVisible({
    timeout: 10_000,
  });
  return requests.length;
}

/** The GPU timing consistency check's list item. */
function gpuCheck(page: Page) {
  return page
    .locator(".fpm-check-list__item")
    .filter({ has: page.getByRole("heading", { name: "GPU timing vs. claimed graphics chip" }) });
}

test.use({ locale: "en-US" });

test("runs the GPU test only on request, sends nothing and leaves the ID alone", async ({
  page,
}) => {
  await page.goto("/");
  const id = await readId(page);
  await expect(gpuCheck(page)).toContainText("Run the experimental GPU test above to compare.");

  const sent = await runGpuTest(page);

  expect(sent).toBe(0);
  // Headless Chromium usually has WebGPU but no adapter; with one, the test finishes normally.
  await expect(
    page
      .locator(".fpm-gpu-timing__result")
      .getByText(
        /^(Run 1: signature [0-9a-f]{12}|No WebGPU adapter is available in this browser\.)$/,
      ),
  ).toBeVisible();
  expect(await readId(page)).toBe(id);
});
