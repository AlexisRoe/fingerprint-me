/**
 * One keystroke as the demo keeps it: only when it was pressed and released (ms, page clock), never
 * which key it was.
 */
export interface KeystrokeTiming {
  /** When the key went down. */
  down: number;
  /** When it came up. */
  up: number;
}

/** One pointer position as the demo keeps it. */
export interface PointerSample {
  /** Horizontal position in CSS pixels, relative to the area. */
  x: number;
  /** Vertical position in CSS pixels, relative to the area. */
  y: number;
  /** When, in ms (page clock). */
  t: number;
}

/** The middle and the spread of a set of durations. */
export interface Spread {
  /** Median, in ms. */
  median: number;
  /** Median absolute deviation from the median, in ms: how much it varies. */
  spread: number;
}

/** A typing rhythm: how long keys are held and the gaps between them. */
export interface KeystrokeRhythm {
  /** How many keystrokes it was measured on. */
  keys: number;
  /** How long keys are held down ("dwell"). */
  dwell: Spread;
  /** From releasing one key to pressing the next ("flight"); negative when keys overlap. */
  flight: Spread;
}

/** How a pointer (mouse, pen or finger) moved. */
export interface PointerDynamics {
  /** How many samples it was measured on. */
  samples: number;
  /** Median speed, in CSS pixels per millisecond; `null` when no step took time. */
  speed: number | null;
  /** Speed's spread relative to its median (0: constant speed); `null` without a speed. */
  speedVariation: number | null;
  /**
   * How straight the longer strokes are, from 0 to 1 (1: ruler-straight); `null` when no stroke was
   * long enough.
   */
  straightness: number | null;
  /** Share of steps (0–1) that took no time at all, as synthetic moves do. */
  instantShare: number;
}

/** Why the demo thinks the input came from a person or a script; a text under `behaviour.reasons`. */
export type BehaviourReason =
  | "instantKeys"
  | "regularTyping"
  | "straightStrokes"
  | "instantMoves"
  | "constantSpeed"
  | "variedTyping"
  | "curvedStrokes";

/** The demo's guess: a person, a script, or not enough input yet. */
export type BehaviourVerdict = "human" | "automated" | "unsure";

/** The guess with its reasons. */
export interface HumanLikelihood {
  /** The guess. */
  verdict: BehaviourVerdict;
  /** What led to it, most telling first; empty when unsure. */
  reasons: BehaviourReason[];
}

/** What the copied report contains of the demo, only when the visitor asks for it. */
export interface BehaviourReport {
  /** The last typing attempt's rhythm, or `null`. */
  typing: KeystrokeRhythm | null;
  /** The previous attempt's rhythm, or `null`. */
  previousTyping: KeystrokeRhythm | null;
  /** How alike the two attempts are, 0–1, or `null` with fewer than two. */
  attemptsAlike: number | null;
  /** How the pointer moved, or `null`. */
  pointer: PointerDynamics | null;
  /** The guess. */
  likelihood: HumanLikelihood;
}

/** A pointer movement in the units the page shows. */
export interface PointerFigures {
  /** Median speed in CSS pixels per second, whole; `null` when no step took time. */
  speedPerSecond: number | null;
  /** How much the speed varies, in whole percent of the median; `null` without a speed. */
  variationPercent: number | null;
  /** How straight the strokes are, in whole percent; `null` when none was long enough. */
  straightPercent: number | null;
  /** Share of steps that took no time, in whole percent. */
  instantPercent: number;
}
