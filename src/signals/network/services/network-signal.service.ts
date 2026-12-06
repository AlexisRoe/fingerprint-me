import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the network signal reads. */
export interface NetworkSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** The Network Information API (Chromium only). */
    connection?: {
      /** Speed class: `"slow-2g"`, `"2g"`, `"3g"` or `"4g"`. */
      effectiveType?: string;
      /** Estimated round trip in milliseconds, rounded to 25 ms. */
      rtt?: number;
      /** Estimated bandwidth in Mbit/s, rounded to 25 kbit/s. */
      downlink?: number;
      /** Whether the user asked for reduced data use. */
      saveData?: boolean;
    };
  };
}

/**
 * Reads the connection estimate Chromium gives pages: speed class, round trip, bandwidth and the
 * data saver flag. Volatile: never part of the ID. `unsupported` without the API.
 *
 * @example
 * await collectNetwork(); // summary "4g · 50 ms · 10 Mbit/s"
 */
export async function collectNetwork(
  source: NetworkSource = globalThis as unknown as NetworkSource,
): Promise<SignalReading> {
  const connection = source.navigator?.connection;
  if (!connection) return { status: "unsupported" };
  const value = {
    effectiveType: connection.effectiveType ?? null,
    rtt: connection.rtt ?? null,
    downlink: connection.downlink ?? null,
    saveData: connection.saveData === true,
  };

  return {
    status: "ok",
    value,
    summary: {
      key: "network",
      params: {
        type: value.effectiveType ?? "?",
        rtt: value.rtt ?? "?",
        downlink: value.downlink ?? "?",
      },
    },
  };
}
