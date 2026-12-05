import { FINGERPRINT_ID_LENGTH } from "@/app/config/fingerprint.config";
import type { SignalDefinition, SignalResult } from "@/signals/types/signal.types";
import { sha256Hex, stableStringify } from "@/signals/utils/hash.utils";

/** Results that make up the ID: read, stable enough (`partOfId`) and not randomised by the browser. */
export function idComponents(
  definitions: readonly SignalDefinition[],
  results: readonly SignalResult[],
): SignalResult[] {
  const inId = new Set(definitions.filter((d) => d.partOfId).map((d) => d.id));
  return results.filter(
    (result) => inId.has(result.id) && result.reading.status === "ok" && !result.reading.randomised,
  );
}

/**
 * The browser ID: the first 12 hex characters of a SHA-256 over the hashes of the ID's components,
 * keyed by signal, so the order signals finish in never matters. Like a tracker's ID it survives
 * clearing cookies, but it is computed in the page and never sent anywhere. `null` when no component
 * could be read.
 *
 * @example
 * await computeFingerprintId(SIGNAL_DEFINITIONS, results); // "a3f91c07e2b4"
 */
export async function computeFingerprintId(
  definitions: readonly SignalDefinition[],
  results: readonly SignalResult[],
): Promise<string | null> {
  const components = idComponents(definitions, results);
  if (components.length === 0) return null;

  const hashes = Object.fromEntries(components.map((result) => [result.id, result.hash]));
  const digest = await sha256Hex(stableStringify(hashes));
  return digest.slice(0, FINGERPRINT_ID_LENGTH);
}

/**
 * Splits an ID into groups of four for reading aloud and comparing.
 *
 * @example
 * formatFingerprintId("a3f91c07e2b4"); // "a3f9 1c07 e2b4"
 */
export function formatFingerprintId(id: string): string {
  return id.match(/.{1,4}/g)?.join(" ") ?? "";
}
