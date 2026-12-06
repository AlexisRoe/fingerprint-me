import { describe, expect, it } from "vitest";
import { humanLikelihood } from "@/behaviour/services/human-likelihood.service";
import type { KeystrokeRhythm, PointerDynamics } from "@/behaviour/types/behaviour.types";

const PERSON_TYPING: KeystrokeRhythm = {
  keys: 24,
  dwell: { median: 98, spread: 14 },
  flight: { median: 130, spread: 35 },
};
const PERSON_POINTER: PointerDynamics = {
  samples: 80,
  speed: 0.6,
  speedVariation: 0.4,
  straightness: 0.9,
  instantShare: 0,
};

describe("humanLikelihood", () => {
  it("finds varied typing and curved strokes human", () => {
    expect(humanLikelihood(PERSON_TYPING, PERSON_POINTER)).toEqual({
      verdict: "human",
      reasons: ["variedTyping", "curvedStrokes"],
    });
  });

  it("is unsure without enough input", () => {
    expect(humanLikelihood(null, null)).toEqual({ verdict: "unsure", reasons: [] });
  });

  it("is unsure about a pointer that moved too little to judge", () => {
    const short = { ...PERSON_POINTER, straightness: null, speedVariation: null };

    expect(humanLikelihood(null, short)).toEqual({ verdict: "unsure", reasons: [] });
  });

  it.each([
    ["keys pressed and released at once", { dwell: { median: 0, spread: 0 } }, "instantKeys"],
    ["just under the instant-key limit", { dwell: { median: 7.9, spread: 3 } }, "instantKeys"],
    ["a fixed delay between keys", { flight: { median: 50, spread: 0 } }, "regularTyping"],
    ["just under the regularity limit", { flight: { median: 50, spread: 4.9 } }, "regularTyping"],
  ])("spots scripted typing: %s", (_case, change, reason) => {
    const result = humanLikelihood({ ...PERSON_TYPING, ...change }, null);

    expect(result.verdict).toBe("automated");
    expect(result.reasons).toContain(reason);
  });

  it.each([
    ["at the instant-key limit", { dwell: { median: 8, spread: 3 } }],
    ["at the regularity limit", { flight: { median: 50, spread: 5 } }],
  ])("counts typing %s as human", (_case, change) => {
    expect(humanLikelihood({ ...PERSON_TYPING, ...change }, null).verdict).toBe("human");
  });

  it.each([
    ["timeless jumps", { instantShare: 0.51 }, "instantMoves"],
    ["ruler-straight strokes", { straightness: 1 }, "straightStrokes"],
    ["machine-constant speed", { speedVariation: 0.01 }, "constantSpeed"],
  ])("spots a scripted pointer: %s", (_case, change, reason) => {
    const result = humanLikelihood(null, { ...PERSON_POINTER, ...change });

    expect(result).toEqual({ verdict: "automated", reasons: [reason] });
  });

  it("lets automation win over human-looking input, listing every reason", () => {
    const script = { ...PERSON_POINTER, instantShare: 1, straightness: 1 };

    expect(humanLikelihood(PERSON_TYPING, script)).toEqual({
      verdict: "automated",
      reasons: ["instantMoves", "straightStrokes"],
    });
  });
});
