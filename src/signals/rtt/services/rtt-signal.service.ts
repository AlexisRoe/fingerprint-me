import {
  EDGE_SERVER_TIMING_NAME,
  INFO_ENDPOINT,
} from "@/server-info/constants/server-info.constants";
import type { CollectContext, SignalReading } from "@/signals/types/signal.types";
import { finiteOrNull } from "@/signals/utils/value-guards.utils";

/** The parts of a `PerformanceResourceTiming` entry the signal reads. */
export interface ResourceTimingLike {
  /** The requested URL. */
  name: string;
  /** When the browser sent the request, in milliseconds since the page started; 0 when hidden. */
  requestStart: number;
  /** When the first byte of the answer arrived, in milliseconds since the page started; 0 when hidden. */
  responseStart: number;
  /** The server's `Server-Timing` entries. */
  serverTiming?: ReadonlyArray<{
    /** Entry name; the worker uses `edge`. */
    name: string;
    /** Milliseconds the server spent. */
    duration: number;
  }>;
}

/** The browser globals the round trip signal reads. */
export interface RttSource {
  /** Resource Timing; missing in very old browsers. */
  performance?: {
    /** The timing entries of every request of the page. */
    getEntriesByType: (type: "resource") => readonly ResourceTimingLike[];
  };
}

/**
 * How long the page waited for the first byte of `/api/info`, minus the time the worker spent (its
 * `Server-Timing`): the round trip as the page experienced it, in whole milliseconds. `null` when the
 * request has no timing entry, the browser hides its timing or the entry is malformed.
 */
function pageRoundTrip(source: RttSource): number | null {
  try {
    const entries = source.performance?.getEntriesByType("resource") ?? [];
    const entry = entries.filter((candidate) => isInfoRequest(candidate.name)).at(-1);
    if (!entry) return null;
    const requestStart = finiteOrNull(entry.requestStart);
    const responseStart = finiteOrNull(entry.responseStart);
    if (!requestStart || !responseStart) return null;
    const edge = entry.serverTiming?.find((timing) => timing.name === EDGE_SERVER_TIMING_NAME);
    const worker = finiteOrNull(edge?.duration) ?? 0;
    return Math.max(0, Math.round(responseStart - requestStart - worker));
  } catch {
    return null;
  }
}

/** Whether a timing entry's URL is exactly the page's `/api/info` request. */
function isInfoRequest(name: string): boolean {
  try {
    const url = new URL(name);
    return url.pathname === INFO_ENDPOINT && url.search === "";
  } catch {
    return false;
  }
}

/**
 * The round trip from the browser to the Cloudflare data centre that answered (QUIC for HTTP/3, else
 * TCP), that data centre's airport code, and the round trip as the page itself experienced it on the
 * same request (its wait for the first byte, minus the worker's own time). Behind a proxy the two
 * differ: Cloudflare measures only to the proxy, the page waits for the whole way. Volatile, so not
 * part of the ID. The card shows e.g. "18 ms to FRA · 25 ms seen by the page". `failed` when the
 * server could not be asked, `unsupported` when no round trip was measured.
 *
 * @param source Defaults to the browser window; tests pass fake timing entries.
 * @example
 * await collectRtt({ serverInfo: createServerInfoLoader() });
 */
export async function collectRtt(
  context: Pick<CollectContext, "serverInfo">,
  source: RttSource = globalThis as unknown as RttSource,
): Promise<SignalReading> {
  const info = await context.serverInfo();
  if (!info) return { status: "failed" };
  const { clientQuicRtt, clientTcpRtt, colo } = info.network;
  // Cloudflare reports 0 for the transport that was not used.
  const rtt = clientQuicRtt || clientTcpRtt || null;
  if (rtt === null) return { status: "unsupported" };
  const browserRtt = pageRoundTrip(source);
  const shownColo = colo ?? "?";

  return {
    status: "ok",
    value: { rtt, colo, transport: clientQuicRtt ? "quic" : "tcp", browserRtt },
    summary:
      browserRtt === null
        ? { key: "rtt", params: { rtt, colo: shownColo } }
        : { key: "rttCompared", params: { rtt, colo: shownColo, browser: browserRtt } },
  };
}
