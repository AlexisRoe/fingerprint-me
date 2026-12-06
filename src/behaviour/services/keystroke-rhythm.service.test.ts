import { describe, expect, it } from "vitest";
import { compareRhythms, keystrokeRhythm } from "@/behaviour/services/keystroke-rhythm.service";
import type { KeystrokeTiming } from "@/behaviour/types/behaviour.types";

/** Keystrokes from (hold, gap) pairs in ms, starting at `start`. */
function typed(pairs: ReadonlyArray<readonly [hold: number, gap: number]>, start = 1000) {
  const strokes: KeystrokeTiming[] = [];
  let time = start;
  for (const [hold, gap] of pairs) {
    strokes.push({ down: time, up: time + hold });
    time += hold + gap;
  }
  return strokes;
}

/** A person's typing: holds around 100 ms, gaps around 120 ms, varying. */
const PERSON = typed([
  [95, 130],
  [110, 90],
  [88, 160],
  [102, 120],
  [130, 100],
  [91, 140],
  [99, 115],
  [120, 180],
  [85, 105],
  [104, 125],
  [97, 150],
  [112, 110],
]);

describe("keystrokeRhythm", () => {
  it("measures holds and gaps of a person's typing", () => {
    expect(keystrokeRhythm(PERSON)).toEqual({
      keys: 12,
      dwell: { median: 100.5, spread: 9.5 },
      flight: { median: 125, spread: 20 },
    });
  });

  it("finds a script's fixed delay perfectly regular and its keys instant", () => {
    const script = typed(Array.from({ length: 12 }, () => [0, 50] as const));

    expect(keystrokeRhythm(script)).toEqual({
      keys: 12,
      dwell: { median: 0, spread: 0 },
      flight: { median: 50, spread: 0 },
    });
  });

  it.each([
    ["no keystrokes", []],
    ["one keystroke", typed([[100, 0]])],
    ["nine keystrokes, one short of enough", PERSON.slice(0, 9)],
  ])("needs enough keys: %s gives nothing", (_case, strokes) => {
    expect(keystrokeRhythm(strokes)).toBeNull();
  });

  it("counts exactly enough keystrokes", () => {
    expect(keystrokeRhythm(PERSON.slice(0, 10))?.keys).toBe(10);
  });

  it.each([
    ["negative", { down: -5, up: 10 }],
    ["huge", { down: 1e12, up: 1e12 + 90 }],
    ["not a number", { down: Number.NaN, up: 100 }],
    ["infinite", { down: 0, up: Number.POSITIVE_INFINITY }],
    ["released before pressed", { down: 500, up: 400 }],
    ["a held key (auto-repeat territory)", { down: 0, up: 5000 }],
  ])("drops a broken or held keystroke: %s", (_case, broken) => {
    expect(keystrokeRhythm([...PERSON, broken])?.keys).toBe(12);
  });

  it("ignores a long pause between keys, but keeps the keys", () => {
    const paused = [...PERSON, { down: 60_000, up: 60_100 }];

    expect(keystrokeRhythm(paused)).toMatchObject({
      keys: 13,
      flight: keystrokeRhythm(PERSON)?.flight,
    });
  });

  it("handles keys pressed out of order and overlapping (rollover)", () => {
    const rollover = [...PERSON].reverse();
    const first = PERSON[0]?.down ?? 0;
    rollover.push({ down: first + 50, up: first + 140 });

    const rhythm = keystrokeRhythm(rollover);

    expect(rhythm?.keys).toBe(13);
    expect(rhythm?.flight.median).toBeLessThan(125);
  });
});

describe("compareRhythms", () => {
  const person = keystrokeRhythm(PERSON);
  if (!person) throw new Error("fixture");

  it("rates identical rhythms 1", () => {
    expect(compareRhythms(person, person)).toBe(1);
  });

  it("rates the same person a little slower as similar, but not identical", () => {
    const slower = { ...person, flight: { median: 140, spread: 20 } };
    const alike = compareRhythms(person, slower);

    expect(alike).toBeGreaterThan(0.8);
    expect(alike).toBeLessThan(1);
  });

  it("rates a person and a script far apart", () => {
    const script = { keys: 12, dwell: { median: 0, spread: 0 }, flight: { median: 50, spread: 0 } };

    expect(compareRhythms(person, script)).toBeLessThan(0.3);
  });
});
