import { describe, expect, it } from "vitest";
import { pointerDynamics, pointerFigures } from "@/behaviour/services/pointer-dynamics.service";
import type { PointerSample } from "@/behaviour/types/behaviour.types";

/** A hand-drawn arc: curved, with speed rising and falling, one sample every 16 ms. */
function arc(count = 40, start = 0): PointerSample[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / (count - 1)) * Math.PI;
    const ease = (1 - Math.cos(angle)) / 2;
    return { x: 200 * ease, y: 80 * Math.sin(ease * Math.PI), t: start + index * 16 };
  });
}

/** A scripted move: a ruler-straight line in equal steps, all at the same moment. */
function scripted(count = 40): PointerSample[] {
  return Array.from({ length: count }, (_, index) => ({ x: index * 10, y: index * 5, t: 500 }));
}

describe("pointerDynamics", () => {
  it("describes a person's curved, uneven stroke", () => {
    const dynamics = pointerDynamics(arc());

    expect(dynamics).toMatchObject({ samples: 40, instantShare: 0 });
    expect(dynamics?.straightness).toBeLessThan(0.95);
    expect(dynamics?.speedVariation).toBeGreaterThan(0.1);
    expect(dynamics?.speed).toBeGreaterThan(0);
  });

  it("finds a scripted move straight and timeless", () => {
    expect(pointerDynamics(scripted())).toEqual({
      samples: 40,
      speed: null,
      speedVariation: null,
      straightness: 1,
      instantShare: 1,
    });
  });

  it("finds a straight line at constant speed as such", () => {
    const line = Array.from({ length: 30 }, (_, index) => ({ x: index * 8, y: 0, t: index * 16 }));

    expect(pointerDynamics(line)).toMatchObject({ straightness: 1, speedVariation: 0, speed: 0.5 });
  });

  it.each([
    ["no samples", []],
    ["nineteen samples, one short of enough", arc(19)],
  ])("needs enough samples: %s gives nothing", (_case, samples) => {
    expect(pointerDynamics(samples)).toBeNull();
  });

  it("counts exactly enough samples", () => {
    expect(pointerDynamics(arc(20))?.samples).toBe(20);
  });

  it.each([
    ["a non-finite position", { x: Number.NaN, y: 0, t: 10 }],
    ["an infinite position", { x: Number.POSITIVE_INFINITY, y: 0, t: 10 }],
    ["a negative time", { x: 0, y: 0, t: -1 }],
    ["a huge time", { x: 0, y: 0, t: 1e12 }],
    ["a time going backwards", { x: 0, y: 0, t: 1 }],
  ])("drops a broken sample: %s", (_case, broken) => {
    expect(pointerDynamics([...arc(), broken])?.samples).toBe(40);
  });

  it("splits strokes at pauses and judges only long enough ones", () => {
    const twoStrokes = [...arc(), ...arc(40, 2000)];
    const tiny = Array.from({ length: 25 }, (_, index) => ({ x: index, y: 0, t: index * 16 }));

    expect(pointerDynamics(twoStrokes)?.straightness).toBe(pointerDynamics(arc())?.straightness);
    expect(pointerDynamics(tiny)?.straightness).toBeNull();
  });

  it("is not fooled by a pointer that stays still", () => {
    const still = Array.from({ length: 25 }, (_, index) => ({ x: 5, y: 5, t: index * 16 }));

    expect(pointerDynamics(still)).toEqual({
      samples: 25,
      speed: null,
      speedVariation: null,
      straightness: null,
      instantShare: 0,
    });
  });
});

describe("pointerFigures", () => {
  it("shows speed per second and shares in whole percent", () => {
    expect(
      pointerFigures({
        samples: 40,
        speed: 0.6234,
        speedVariation: 0.414,
        straightness: 0.927,
        instantShare: 0.05,
      }),
    ).toEqual({
      speedPerSecond: 623,
      variationPercent: 41,
      straightPercent: 93,
      instantPercent: 5,
    });
  });

  it("keeps missing figures missing", () => {
    expect(
      pointerFigures({
        samples: 40,
        speed: null,
        speedVariation: null,
        straightness: null,
        instantShare: 1,
      }),
    ).toEqual({
      speedPerSecond: null,
      variationPercent: null,
      straightPercent: null,
      instantPercent: 100,
    });
  });
});
