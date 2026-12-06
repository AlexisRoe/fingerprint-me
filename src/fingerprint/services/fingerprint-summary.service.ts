import { idComponents } from "@/fingerprint/services/fingerprint-id.service";
import type { Protection } from "@/fingerprint/types/fingerprint.types";
import type { SignalDefinition, SignalResult } from "@/signals/types/signal.types";
import { describeBrowser } from "@/signals/version/services/describe-browser.service";
import type { BrowserDescription, VersionValue } from "@/signals/version/types/version.types";

/** The `ok` value of one signal, or `undefined`. */
function readingValue(results: readonly SignalResult[], id: SignalResult["id"]): unknown {
  const reading = results.find((result) => result.id === id)?.reading;
  return reading?.status === "ok" ? reading.value : undefined;
}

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
 * Anti-fingerprinting protections visible in the readings:
 * - `brave`: the browser names itself Brave (it randomises several signals per site);
 * - `randomised`: at least one signal changed between two reads in a row;
 * - `resistFingerprinting`: Firefox reporting UTC as its time zone, which its resistFingerprinting
 *   mode (also used by Tor Browser) forces. A heuristic: a Firefox user really living in UTC matches too.
 *
 * @example
 * detectProtections(results); // ["brave", "randomised"]
 */
export function detectProtections(results: readonly SignalResult[]): Protection[] {
  const protections: Protection[] = [];
  const browser = browserOf(results)?.browser;
  if (browser === "Brave") protections.push("brave");
  if (results.some((result) => result.reading.status === "ok" && result.reading.randomised)) {
    protections.push("randomised");
  }
  const timezone = readingValue(results, "timezone") as { timeZone?: unknown } | undefined;
  if (browser === "Firefox" && timezone?.timeZone === "UTC")
    protections.push("resistFingerprinting");
  return protections;
}
