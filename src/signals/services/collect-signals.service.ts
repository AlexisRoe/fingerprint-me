import type {
  CollectContext,
  SignalDefinition,
  SignalReading,
  SignalResult,
} from "@/signals/types/signal.types";
import { hashValue } from "@/signals/utils/hash.utils";

/** Settles with `promise`, or rejects once `timeoutMs` has passed. */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Reads one signal; any throw, rejection or timeout becomes a `failed` reading. */
async function collectOne(
  definition: SignalDefinition,
  timeoutMs: number,
  context: CollectContext,
): Promise<SignalResult> {
  let reading: SignalReading;
  try {
    reading = await withTimeout(definition.collect(context), timeoutMs);
  } catch {
    reading = { status: "failed" };
  }
  let hash: string | null = null;
  try {
    hash = reading.status === "ok" ? await hashValue(reading.value) : null;
  } catch {
    // Web Crypto is missing in insecure contexts; the reading is still worth showing.
    hash = null;
  }
  return { id: definition.id, reading, hash };
}

/**
 * Reads every signal and hashes each successful value (`hash: null` when
 * hashing is impossible, e.g. without Web Crypto). Signals run in parallel, except those marked
 * `runLast` (GPU work that can disturb other measurements), which run afterwards one at a time, as
 * FingerprintJS does. A signal that throws, rejects or exceeds `timeoutMs` is reported as `failed`;
 * the others are unaffected. Results come back in the order of `definitions`.
 *
 * @param timeoutMs Longest one signal may take, in milliseconds.
 * @param context Shared by every signal of this run (see {@link CollectContext}).
 * @example
 * const results = await collectSignals(SIGNAL_DEFINITIONS, SIGNAL_TIMEOUT_MS, createCollectContext());
 */
export async function collectSignals(
  definitions: readonly SignalDefinition[],
  timeoutMs: number,
  context: CollectContext,
): Promise<SignalResult[]> {
  const parallel = definitions.filter((definition) => !definition.runLast);
  const last = definitions.filter((definition) => definition.runLast);

  const results = await Promise.all(
    parallel.map((definition) => collectOne(definition, timeoutMs, context)),
  );
  for (const definition of last) results.push(await collectOne(definition, timeoutMs, context));

  const byId = new Map(results.map((result) => [result.id, result]));
  return definitions.flatMap((definition) => byId.get(definition.id) ?? []);
}
