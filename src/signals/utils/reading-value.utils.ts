import type { SignalId, SignalResult } from "@/signals/types/signal.types";

/**
 * The raw value of one signal when it was read (`ok`), or `undefined` when it was not read, could
 * not be read or is unknown. The value is the collector's untyped JSON; check its shape before use.
 *
 * @example
 * readingValue(results, "languages"); // ["de-DE", "en"] | undefined
 */
export function readingValue(results: readonly SignalResult[], id: SignalId): unknown {
  const reading = results.find((result) => result.id === id)?.reading;
  return reading?.status === "ok" ? reading.value : undefined;
}
