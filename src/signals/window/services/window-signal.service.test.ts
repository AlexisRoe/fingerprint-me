import { describe, expect, it } from "vitest";
import { collectWindow } from "@/signals/window/services/window-signal.service";

const DESKTOP = {
  innerWidth: 1280,
  innerHeight: 720,
  outerWidth: 1296,
  outerHeight: 808,
  screenX: 120,
  screenY: 25,
  screen: { orientation: { type: "landscape-primary", angle: 0 } },
};

describe("collectWindow", () => {
  it("reads the page and window size, the window position and the screen orientation", async () => {
    await expect(collectWindow(DESKTOP)).resolves.toEqual({
      status: "ok",
      value: {
        innerWidth: 1280,
        innerHeight: 720,
        outerWidth: 1296,
        outerHeight: 808,
        screenX: 120,
        screenY: 25,
        orientation: "landscape-primary",
        orientationAngle: 0,
      },
      summary: {
        key: "window",
        params: { width: 1280, height: 720, chromeHeight: 88, x: 120, y: 25 },
      },
    });
  });

  it("reads a rotated phone", async () => {
    const reading = await collectWindow({
      ...DESKTOP,
      screen: { orientation: { type: "landscape-secondary", angle: 270 } },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      orientation: "landscape-secondary",
      orientationAngle: 270,
    });
  });

  it("works without the orientation API (older Safari)", async () => {
    const reading = await collectWindow({ ...DESKTOP, screen: {} });

    expect(reading.status === "ok" && reading.value).toMatchObject({
      orientation: null,
      orientationAngle: null,
    });
  });

  it("does not report a negative browser bar height when the outer size is hidden", async () => {
    const reading = await collectWindow({ ...DESKTOP, outerWidth: 0, outerHeight: 0 });

    expect(reading.status === "ok" && reading.summary.params?.chromeHeight).toBe(0);
  });

  it.each([
    ["NaN", Number.NaN],
    ["a string", "120"],
    ["missing", undefined],
  ])("stores a window position that is %s as null", async (_, screenX) => {
    const reading = await collectWindow({ ...DESKTOP, screenX: screenX as number });

    expect(reading.status === "ok" && reading.value).toMatchObject({ screenX: null });
  });

  it("ignores an orientation type that is not text", async () => {
    const reading = await collectWindow({
      ...DESKTOP,
      screen: { orientation: { type: 42 as unknown as string, angle: 0 } },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ orientation: null });
  });

  it("is unsupported without a page size", async () => {
    await expect(collectWindow({})).resolves.toEqual({ status: "unsupported" });
  });
});
