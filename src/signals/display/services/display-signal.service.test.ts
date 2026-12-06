import { describe, expect, it } from "vitest";
import type { CssProbeHits } from "@/css-probe/types/css-probe.types";
import { collectDisplay } from "@/signals/display/services/display-signal.service";

const context = (hits: CssProbeHits | null) => ({ cssProbe: async () => hits });

describe("collectDisplay", () => {
  it("reads a dark, wide-gamut desktop screen", async () => {
    const reading = await collectDisplay(
      context({
        "color-scheme": ["dark"],
        "reduced-motion": ["no-preference"],
        "color-gamut": ["p3", "srgb"],
        pointer: ["fine"],
        grid: ["yes"],
      }),
    );

    expect(reading).toEqual({
      status: "ok",
      value: {
        "color-scheme": ["dark"],
        "reduced-motion": ["no-preference"],
        "color-gamut": ["srgb", "p3"],
        pointer: ["fine"],
      },
      summary: {
        key: "display",
        params: {
          scheme: { token: "displayDark" },
          motion: { token: "motionNormal" },
          gamut: "sRGB+P3",
        },
      },
    });
  });

  it("reads a light scheme with reduced motion", async () => {
    const reading = await collectDisplay(
      context({ "color-scheme": ["light"], "reduced-motion": ["reduce"], "color-gamut": ["srgb"] }),
    );

    expect(reading).toMatchObject({
      summary: {
        params: {
          scheme: { token: "displayLight" },
          motion: { token: "motionReduced" },
          gamut: "sRGB",
        },
      },
    });
  });

  it("says unknown for settings the browser does not report", async () => {
    const reading = await collectDisplay(context({ pointer: ["coarse"] }));

    expect(reading).toMatchObject({
      summary: {
        params: {
          scheme: { token: "displayUnknown" },
          motion: { token: "displayUnknown" },
          gamut: "?",
        },
      },
    });
  });

  it("ignores values outside the catalogue", async () => {
    const reading = await collectDisplay(context({ "color-scheme": ["dark", "purple"] }));

    expect(reading).toMatchObject({ value: { "color-scheme": ["dark"] } });
  });

  it("is failed when the probe could not run", async () => {
    await expect(collectDisplay(context(null))).resolves.toEqual({ status: "failed" });
  });

  it("is blocked when no media answer arrived", async () => {
    await expect(collectDisplay(context({ grid: ["yes"] }))).resolves.toEqual({
      status: "blocked",
    });
  });
});
