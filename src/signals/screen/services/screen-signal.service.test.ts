import { describe, expect, it } from "vitest";
import { collectScreen } from "@/signals/screen/services/screen-signal.service";

const RETINA = {
  screen: { width: 1512, height: 982, availWidth: 1512, availHeight: 944, colorDepth: 30 },
  devicePixelRatio: 2,
};

describe("collectScreen", () => {
  it("reads size, available area, colour depth and pixel ratio", async () => {
    await expect(collectScreen(RETINA)).resolves.toEqual({
      status: "ok",
      value: {
        width: 1512,
        height: 982,
        availWidth: 1512,
        availHeight: 944,
        colorDepth: 30,
        pixelRatio: 2,
      },
      summary: { key: "screen", params: { width: 3024, height: 1964, ratio: 2, depth: 30 } },
    });
  });

  it("rounds a fractional zoom ratio for display", async () => {
    const reading = await collectScreen({ ...RETINA, devicePixelRatio: 1.3333333 });

    expect(reading.status === "ok" && reading.summary.params?.ratio).toBe(1.33);
  });

  it("assumes a ratio of 1 when the browser does not report one", async () => {
    const reading = await collectScreen({ screen: RETINA.screen });

    expect(reading.status === "ok" && reading.summary.params?.width).toBe(1512);
  });

  it("is unsupported without a screen object", async () => {
    await expect(collectScreen({})).resolves.toEqual({ status: "unsupported" });
  });
});
