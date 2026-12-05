import { describe, expect, it } from "vitest";
import { collectTouch } from "@/signals/touch/services/touch-signal.service";

/** A matchMedia that matches exactly the given queries. */
const media =
  (...queries: string[]) =>
  (query: string) => ({ matches: queries.includes(query) });

describe("collectTouch", () => {
  it("recognises a desktop with a mouse", async () => {
    await expect(
      collectTouch({
        navigator: { maxTouchPoints: 0 },
        matchMedia: media("(pointer: fine)", "(hover: hover)"),
      }),
    ).resolves.toEqual({
      status: "ok",
      value: { maxTouchPoints: 0, pointer: "fine", hover: true },
      summary: { key: "touchNone", params: { points: 0, pointer: { token: "pointerFine" } } },
    });
  });

  it("recognises a phone with a finger", async () => {
    const reading = await collectTouch({
      navigator: { maxTouchPoints: 5 },
      matchMedia: media("(pointer: coarse)"),
    });

    expect(reading).toEqual({
      status: "ok",
      value: { maxTouchPoints: 5, pointer: "coarse", hover: false },
      summary: { key: "touchPoints", params: { points: 5, pointer: { token: "pointerCoarse" } } },
    });
  });

  it("reports no pointer where media queries are unavailable", async () => {
    const reading = await collectTouch({ navigator: {} });

    expect(reading.status === "ok" && reading.value).toEqual({
      maxTouchPoints: 0,
      pointer: "none",
      hover: false,
    });
  });

  it("is unsupported without a navigator", async () => {
    await expect(collectTouch({})).resolves.toEqual({ status: "unsupported" });
  });
});
