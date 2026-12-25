import { describe, expect, it } from "vitest";
import { MAX_IDENTIFYING_BITS } from "@/app/config/fingerprint.config";
import { BITS_LANDMARKS } from "@/fingerprint/constants/bits-landmarks.constants";
import { placeOnScale } from "@/fingerprint/services/bits-scale.service";
import { SIGNAL_DEFINITIONS } from "@/signals/constants/signal-registry.constants";

/** The ids of the landmarks that `bits` reach. */
const reachedBy = (bits: number) =>
  placeOnScale(bits, 100, BITS_LANDMARKS)
    .landmarks.filter((landmark) => landmark.reached)
    .map((landmark) => landmark.id);

describe("placeOnScale", () => {
  it.each([
    [0, []],
    [9, []],
    [10, ["village"]],
    [19, ["village"]],
    [20, ["village", "city"]],
    [32, ["village", "city"]],
    [33, ["village", "city", "world"]],
    [75, ["village", "city", "world"]],
  ])("%i bits reach %j", (bits, expected) => {
    expect(reachedBy(bits)).toEqual(expected);
  });

  it.each([
    ["the start", 0, 0],
    ["the middle", 55, 50],
    ["the end", 110, 100],
    ["the end when beyond it", 500, 100],
    ["the start when below it", -5, 0],
  ])("places the visitor at %s", (_label, bits, position) => {
    expect(placeOnScale(bits, 110, []).position).toBe(position);
  });

  it("keeps the real number of bits beyond the end of the scale", () => {
    expect(placeOnScale(500, 110, []).bits).toBe(500);
  });
});

describe("the page's scale", () => {
  it("has room for everything the page can measure", () => {
    const all = SIGNAL_DEFINITIONS.reduce((sum, { entropyBits }) => sum + entropyBits, 0);

    expect(MAX_IDENTIFYING_BITS).toBeGreaterThanOrEqual(all);
  });

  it("names groups that the bits really tell apart", () => {
    const people = { village: 1_000, city: 1_000_000, world: 8_000_000_000 };

    for (const { id, bits } of BITS_LANDMARKS) {
      expect(2 ** bits).toBeGreaterThanOrEqual(people[id]);
      expect(2 ** (bits - 1)).toBeLessThan(people[id]);
    }
  });
});
