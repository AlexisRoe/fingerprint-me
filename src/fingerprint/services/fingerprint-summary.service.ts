import { WHEREABOUTS_ORDER } from "@/fingerprint/constants/whereabouts.constants";
import { idComponents } from "@/fingerprint/services/fingerprint-id.service";
import type { Whereabouts } from "@/fingerprint/types/fingerprint.types";
import type { SignalDefinition, SignalResult } from "@/signals/types/signal.types";
import { readingValue } from "@/signals/utils/reading-value.utils";
import { describeBrowser } from "@/signals/version/services/describe-browser.service";
import type { BrowserDescription, VersionValue } from "@/signals/version/types/version.types";

/**
 * Rough identifying information of the browser in bits: the sum of the entropy of every signal that
 * counts towards the ID, rounded. Randomised and unread signals add nothing.
 *
 * @example
 * identifyingBits(SIGNAL_DEFINITIONS, results); // 38
 */
export function identifyingBits(
  definitions: readonly SignalDefinition[],
  results: readonly SignalResult[],
): number {
  const bits = new Map(definitions.map((definition) => [definition.id, definition.entropyBits]));
  const total = idComponents(definitions, results).reduce(
    (sum, result) => sum + (bits.get(result.id) ?? 0),
    0,
  );
  return Math.round(total);
}

/**
 * The browser described from the version signal, or `null` when it was not read.
 *
 * @example
 * browserOf(results); // { browser: "Chrome", version: "143.0.7499.40", os: "macOS 15.2" }
 */
export function browserOf(results: readonly SignalResult[]): BrowserDescription | null {
  const value = readingValue(results, "version");
  if (typeof value !== "object" || value === null) return null;
  if (typeof (value as Partial<VersionValue>).userAgent !== "string") return null;
  return describeBrowser(value as VersionValue);
}

/**
 * Where the visitor seems to be: the IP location when the server could name one, otherwise the
 * device's time zone; `null` when neither was read. The location comes first because it says more
 * about the visitor and is what a tracker sees without asking the browser.
 *
 * @example
 * whereaboutsOf(results); // { kind: "location", summary: { key: "location", params: { city: "Berlin", country: "DE" } } }
 */
export function whereaboutsOf(results: readonly SignalResult[]): Whereabouts | null {
  for (const kind of WHEREABOUTS_ORDER) {
    const reading = results.find((result) => result.id === kind)?.reading;
    if (reading?.status === "ok") return { kind, summary: reading.summary };
  }
  return null;
}
