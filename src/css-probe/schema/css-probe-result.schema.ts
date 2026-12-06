import type { CssProbeHits } from "@/css-probe/types/css-probe.types";
import { isCssProbeTarget } from "@/shared/utils/css-probe-catalogue.utils";

/**
 * Validates what `/api/css/<token>/result` returned (untrusted network input): an object `{ hits }`
 * whose keys and values are all catalogue tests and values. Returns the hits, or `null` when the
 * shape is wrong or anything is outside the catalogue.
 *
 * @example
 * parseCssProbeResult({ hits: { grid: ["yes"] } }); // { grid: ["yes"] }
 * parseCssProbeResult({ hits: { evil: ["x"] } }); // null
 */
export function parseCssProbeResult(input: unknown): CssProbeHits | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const hits = (input as { hits?: unknown }).hits;
  if (typeof hits !== "object" || hits === null || Array.isArray(hits)) return null;

  const result: Record<string, string[]> = {};
  for (const [test, values] of Object.entries(hits)) {
    if (!Array.isArray(values)) return null;
    for (const value of values) {
      if (typeof value !== "string" || !isCssProbeTarget(test, value)) return null;
    }
    result[test] = [...new Set(values as string[])];
  }
  return result;
}
