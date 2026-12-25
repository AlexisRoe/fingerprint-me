import { expect, type Page, test } from "@playwright/test";

test.use({ locale: "en-US" });

/** The behaviour demo section. */
function demo(page: Page) {
  return page.getByRole("region", { name: "How you type and move" });
}

/**
 * Opens the page and waits until the browser has been read and the first-load overlay has gone, so
 * the page can be typed into (it is `inert` while covered, as for a visitor).
 */
async function open(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("browser-id")).toHaveText(/^[0-9a-f]{4} /, {
    timeout: 15_000,
  });
  await expect(page.getByRole("status").filter({ hasText: "Reading your browser…" })).toBeHidden({
    timeout: 15_000,
  });
}

/** Holds and gaps (ms) of a person typing: they vary. */
const HUMAN = [
  [95, 140],
  [120, 90],
  [85, 170],
  [110, 120],
  [140, 100],
  [90, 150],
  [105, 115],
  [125, 190],
  [80, 110],
  [100, 130],
  [115, 160],
  [95, 105],
] as const;

test("spots Playwright's own typing and mouse as automated, sending nothing", async ({ page }) => {
  await open(page);
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  const section = demo(page);

  await section.getByRole("textbox", { name: "Your typing" }).fill("");
  await section.getByRole("textbox", { name: "Your typing" }).pressSequentially("the quick brown", {
    delay: 50,
  });

  await expect(section.getByText("Looks automated")).toBeVisible();
  await expect(
    section.getByText(/pressed and released in the same instant|fixed delay/).first(),
  ).toBeVisible();

  const area = section.getByText(/Move your mouse, pen or finger/);
  await area.scrollIntoViewIfNeeded();
  const box = await area.boundingBox();
  if (!box) throw new Error("no pointer area");
  await page.mouse.move(box.x, box.y);
  await page.mouse.move(box.x + box.width, box.y + box.height, { steps: 30 });

  await expect(section.getByText(/of 20 positions measured/)).toBeVisible();
  await expect(section.getByText("The strokes are ruler-straight.")).toBeVisible();
  expect(requests).toEqual([]);
});

test("finds varied, human-like typing human and compares two attempts", async ({ page }) => {
  await open(page);
  const section = demo(page);
  const field = section.getByRole("textbox", { name: "Your typing" });

  for (const attempt of [0, 1]) {
    await field.focus();
    for (const [index, [hold, gap]] of HUMAN.entries()) {
      const key = "abcdefghijkl"[(index + attempt) % 12] ?? "a";
      await page.keyboard.down(key);
      await page.waitForTimeout(hold);
      await page.keyboard.up(key);
      await page.waitForTimeout(gap);
    }
    if (attempt === 0) {
      await expect(section.getByText("Looks like a person")).toBeVisible();
      await section.getByRole("button", { name: "Type it again" }).click();
      await expect(field).toHaveValue("");
    }
  }

  await expect(section.getByText(/Your two attempts are \d+ % alike/)).toBeVisible();
});

test("keeps the demo out of the copied report until the visitor ticks the box", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  const copy = async () => {
    await page.getByRole("button", { name: "Copy my report" }).click();
    await expect(
      page.getByRole("region", { name: "Notifications" }).getByText(/^Report copied/),
    ).toBeVisible();
    return JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  };
  await demo(page)
    .getByRole("textbox", { name: "Your typing" })
    .pressSequentially("the quick brown");

  expect(await copy()).not.toHaveProperty("behaviour");

  await demo(page).getByRole("checkbox", { name: "Include in my copied report" }).check();
  const report = await copy();

  expect(report.behaviour).toMatchObject({ typing: { keys: 15 } });
  expect(JSON.stringify(report.behaviour)).not.toContain("quick");
});
