import { expect, test } from "@playwright/test";

// A software WebGPU adapter, so the GPU test has an adapter even in headless CI.
test.use({
  locale: "en-US",
  launchOptions: {
    args: [
      "--enable-unsafe-webgpu",
      "--enable-features=Vulkan",
      "--use-webgpu-adapter=swiftshader",
    ],
  },
});

test("times the GPU twice and finds the software renderer consistent", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".fpm-id-card__id")).toHaveText(
    /^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/,
    {
      timeout: 15_000,
    },
  );

  await page.getByRole("button", { name: "Run GPU test" }).click();
  await expect(page.getByRole("button", { name: "Run the GPU test again" })).toBeVisible({
    timeout: 10_000,
  });

  const result = page.locator(".fpm-gpu-timing__result");
  await expect(result.getByText(/^Run 1: signature [0-9a-f]{12}$/)).toBeVisible();
  await expect(result.getByText(/^Run 2: signature [0-9a-f]{12}$/)).toBeVisible();
  await expect(result).toContainText(/The runs are \d+ % alike\./);
  await expect(
    page
      .locator(".fpm-check-list__item")
      .filter({ has: page.getByRole("heading", { name: "GPU timing vs. claimed graphics chip" }) }),
  ).toContainText("Your browser draws in software");
});
