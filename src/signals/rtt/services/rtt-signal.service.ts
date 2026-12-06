import type { CollectContext, SignalReading } from "@/signals/types/signal.types";

/**
 * The round trip from the browser to the Cloudflare data centre that answered (QUIC for HTTP/3,
 * else TCP), and that data centre's airport code. Hints at distance and connection type; volatile.
 * The card shows e.g. "18 ms to FRA". `failed` when the server could not be asked, `unsupported`
 * when no round trip was measured.
 *
 * @example
 * await collectRtt({ serverInfo: createServerInfoLoader() });
 */
export async function collectRtt(
  context: Pick<CollectContext, "serverInfo">,
): Promise<SignalReading> {
  const info = await context.serverInfo();
  if (!info) return { status: "failed" };
  const { clientQuicRtt, clientTcpRtt, colo } = info.network;
  // Cloudflare reports 0 for the transport that was not used.
  const rtt = clientQuicRtt || clientTcpRtt || null;
  if (rtt === null) return { status: "unsupported" };

  return {
    status: "ok",
    value: { rtt, colo, transport: clientQuicRtt ? "quic" : "tcp" },
    summary: { key: "rtt", params: { rtt, colo: colo ?? "?" } },
  };
}
