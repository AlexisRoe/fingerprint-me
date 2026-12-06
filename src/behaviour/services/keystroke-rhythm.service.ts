import { MAX_DWELL_MS, MAX_FLIGHT_MS, MIN_KEYSTROKES } from "@/app/config/behaviour.config";
import { MAX_EVENT_TIME_MS } from "@/behaviour/constants/behaviour.constants";
import { spreadOf } from "@/behaviour/services/behaviour-stats.service";
import type { KeystrokeRhythm, KeystrokeTiming } from "@/behaviour/types/behaviour.types";

/** Whether a timestamp is a plausible page-clock time. */
function isTime(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= MAX_EVENT_TIME_MS;
}

/**
 * The typing rhythm of an attempt: how long keys are held ("dwell") and the gaps between them
 * ("flight"), each as median and spread. Works on timings only; the keys themselves are never known.
 * Drops broken events (negative, huge or reversed times), held keys (longer than `MAX_DWELL_MS`) and
 * pauses (gaps longer than `MAX_FLIGHT_MS`). `null` with fewer than `MIN_KEYSTROKES` usable keys.
 *
 * @example
 * keystrokeRhythm(strokes); // { keys: 24, dwell: { median: 96, spread: 18 }, flight: { … } }
 */
export function keystrokeRhythm(strokes: readonly KeystrokeTiming[]): KeystrokeRhythm | null {
  const valid = strokes
    .filter(({ down, up }) => isTime(down) && isTime(up) && up >= down && up - down <= MAX_DWELL_MS)
    .sort((a, b) => a.down - b.down);
  if (valid.length < MIN_KEYSTROKES) return null;

  const flights: number[] = [];
  for (let index = 1; index < valid.length; index += 1) {
    const previous = valid[index - 1];
    const current = valid[index];
    if (!previous || !current) continue;
    const flight = current.down - previous.up;
    if (Math.abs(flight) <= MAX_FLIGHT_MS) flights.push(flight);
  }
  return {
    keys: valid.length,
    dwell: spreadOf(valid.map(({ down, up }) => up - down)),
    flight: spreadOf(flights),
  };
}

/** How alike two numbers are, 0–1, relative to the larger (at least 1 ms, so tiny values compare sanely). */
function closeness(a: number, b: number): number {
  return 1 - Math.min(1, Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1));
}

/**
 * How alike two typing rhythms are, from 0 to 1 (two decimals), over hold and gap times and their
 * spreads. The same person typing twice comes out similar, but never identical; that is what makes
 * behaviour a (noisy) identifier.
 *
 * @example
 * compareRhythms(first, second); // 0.86
 */
export function compareRhythms(a: KeystrokeRhythm, b: KeystrokeRhythm): number {
  const scores = [
    closeness(a.dwell.median, b.dwell.median),
    closeness(a.flight.median, b.flight.median),
    closeness(a.dwell.spread, b.dwell.spread),
    closeness(a.flight.spread, b.flight.spread),
  ];
  return Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 100) / 100;
}
