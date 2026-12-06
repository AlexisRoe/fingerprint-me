import type { SignalReading } from "@/signals/types/signal.types";

/** The navigator properties the processor signal reads. */
export interface CpuNavigator {
  /** Number of logical CPU cores; Firefox Strict and private windows report 4 or 8. */
  hardwareConcurrency?: number;
  /** RAM class in GB (Chromium only, rounded and capped, e.g. 8). */
  deviceMemory?: number;
}

/** Where the processor signal finds the navigator. */
export interface CpuSource {
  /** The browser's `navigator`. */
  navigator?: CpuNavigator;
}

/** A positive finite number, or `null`. */
function positive(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Reads the processor's logical core count and, in Chromium, the memory class. `unsupported` when the
 * browser reports neither.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectCpu(); // summary "12 cores · 8 GB memory class"
 */
export async function collectCpu(
  source: CpuSource = globalThis as unknown as CpuSource,
): Promise<SignalReading> {
  const cores = positive(source.navigator?.hardwareConcurrency);
  const memory = positive(source.navigator?.deviceMemory);
  if (cores === null && memory === null) return { status: "unsupported" };

  return {
    status: "ok",
    value: { cores, memory },
    summary:
      cores === null
        ? { key: "cpuMemoryOnly", params: { memory: memory ?? "?" } }
        : memory === null
          ? { key: "cpuCores", params: { count: cores } }
          : { key: "cpuCoresMemory", params: { count: cores, memory } },
  };
}
