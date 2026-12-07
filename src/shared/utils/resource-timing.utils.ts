/** The part of `Performance` that {@link clearResourceTimings} uses; tests pass a fake. */
export interface ResourceTimingClearer {
  /** Empties the resource timing list; missing in engines without Resource Timing. */
  clearResourceTimings?: unknown;
}

/**
 * Empties the browser's Resource Timing list, so that a new reading sees only its own requests.
 *
 * The list holds 250 entries by default and records nothing once it is full, so without clearing,
 * code that reads it (the CSS probe waiting for its hits, the RTT signal timing `/api/info`) sees
 * stale or no entries after a few readings in one page (#38). Call it once at the start of every
 * reading, before that reading's requests start.
 *
 * Does nothing when the engine has no such method, and never throws.
 *
 * @see https://w3c.github.io/resource-timing/#dom-performance-clearresourcetimings
 * @example
 * clearResourceTimings(); // the reading's own requests are the only entries from now on
 */
export function clearResourceTimings(
  performanceLike: ResourceTimingClearer | undefined = globalThis.performance,
): void {
  const clear = performanceLike?.clearResourceTimings;
  if (typeof clear !== "function") return;
  try {
    clear.call(performanceLike);
  } catch {
    // Not clearing only makes later readings slower; it must never stop a reading.
  }
}
