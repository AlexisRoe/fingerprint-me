import { describe, expect, it } from "vitest";
import type { CssProbeHits } from "@/css-probe/types/css-probe.types";
import { collectCssFeatures } from "@/signals/css-features/services/css-features-signal.service";

const context = (hits: CssProbeHits | null) => ({ cssProbe: async () => hits });

describe("collectCssFeatures", () => {
  it("lists the supported and unsupported features the probe answered", async () => {
    const reading = await collectCssFeatures(
      context({ grid: ["yes"], has: ["yes"], "moz-appearance": ["no"], "color-scheme": ["dark"] }),
    );

    expect(reading).toEqual({
      status: "ok",
      value: { supported: ["grid", "has"], unsupported: ["moz-appearance"] },
      summary: { key: "cssFeatures", params: { supported: 2, tested: 3 } },
    });
  });

  it("counts a contradictory answer as unsupported, never twice", async () => {
    const reading = await collectCssFeatures(context({ grid: ["no", "yes"], zoom: ["no"] }));

    expect(reading).toMatchObject({ value: { supported: ["grid"], unsupported: ["zoom"] } });
  });

  it("is failed when the probe could not run", async () => {
    await expect(collectCssFeatures(context(null))).resolves.toEqual({ status: "failed" });
  });

  it("is blocked when no feature answer arrived", async () => {
    await expect(collectCssFeatures(context({ "color-scheme": ["dark"] }))).resolves.toEqual({
      status: "blocked",
    });
  });
});
