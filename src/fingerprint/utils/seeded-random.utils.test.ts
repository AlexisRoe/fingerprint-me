import { describe, expect, it } from "vitest";
import { createSeededRandom } from "@/fingerprint/utils/seeded-random.utils";

/** The first `count` numbers of a seed's sequence. */
const sequence = (seed: string, count = 5) => {
  const random = createSeededRandom(seed);
  return Array.from({ length: count }, () => random());
};

describe("createSeededRandom", () => {
  it("repeats the same sequence for the same seed", () => {
    expect(sequence("a3f91c07e2b4")).toEqual(sequence("a3f91c07e2b4"));
  });

  it("gives another sequence for another seed", () => {
    expect(sequence("a3f91c07e2b4")).not.toEqual(sequence("a3f91c07e2b5"));
  });

  it.each(["", "x", "ü🙂", "a".repeat(10_000)])("stays within [0, 1) for seed %#", (seed) => {
    for (const value of sequence(seed, 1000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
