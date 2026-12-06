import { TIMER_SAMPLE_LIMIT, TIMER_STEPS } from "@/signals/timer/constants/timer.constants";
import type { SignalReading } from "@/signals/types/signal.types";
import { finiteOrNull } from "@/signals/utils/value-guards.utils";

/** The browser globals the timer signal reads. */
export interface TimerSource {
  /** The high-resolution clock. */
  performance?: {
    /** Milliseconds since the page started, with a browser-chosen precision. */
    now: () => number;
  };
  /**
   * Whether the page is cross-origin isolated; browsers then allow a finer clock (5 µs instead of
   * 100 µs in Chrome).
   */
  crossOriginIsolated?: boolean;
}

/**
 * Measures how fine the page's high-resolution clock is: it reads `performance.now()` in a tight loop
 * and takes the smallest step it sees. Browsers coarsen the clock against timing attacks (Spectre)
 * and each does it differently: Chrome 100 µs, Firefox and Safari 1 ms, Tor 100 ms; a finer clock
 * means cross-origin isolation. Jitter makes the exact steps vary, so the signal is kept out of the ID.
 * `unsupported` without `performance.now`, `failed` when the clock returns no number, `blocked` when it
 * never moves.
 *
 * @param source Defaults to the browser window; tests pass a fake clock.
 * @example
 * await collectTimer(); // summary "steps of 100 µs"
 */
export async function collectTimer(
  source: TimerSource = globalThis as unknown as TimerSource,
): Promise<SignalReading> {
  const now = source.performance?.now;
  if (typeof now !== "function") return { status: "unsupported" };
  const read = () => finiteOrNull(now.call(source.performance));

  let previous = read();
  if (previous === null) return { status: "failed" };
  let smallest = Number.POSITIVE_INFINITY;
  let steps = 0;
  for (let reads = 0; reads < TIMER_SAMPLE_LIMIT && steps < TIMER_STEPS; reads += 1) {
    const current = read();
    if (current === null) return { status: "failed" };
    const step = current - previous;
    if (step > 0) {
      smallest = Math.min(smallest, step);
      steps += 1;
    }
    previous = current;
  }
  if (steps === 0) return { status: "blocked" };

  // Tenths of a microsecond: removes floating-point noise such as 0.30000000000000004 - 0.2.
  const resolutionMicros = Math.round(smallest * 10_000) / 10;
  return {
    status: "ok",
    value: { resolutionMicros, crossOriginIsolated: source.crossOriginIsolated === true },
    summary: { key: "timer", params: { micros: resolutionMicros } },
  };
}
