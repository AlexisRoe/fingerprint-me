import type { CollectContext, SignalReading } from "@/signals/types/signal.types";

/**
 * How the browser set up its encrypted connection: TLS version, cipher, the HTTP version, and hashes
 * of the cipher suites and extensions it offered, which identify the browser's TLS library family.
 * The card shows e.g. "TLSv1.3 · HTTP/3". `failed` when the server could not be asked, `unsupported`
 * when it saw no TLS (plain HTTP in local development).
 *
 * @example
 * await collectTls({ serverInfo: createServerInfoLoader() });
 */
export async function collectTls(
  context: Pick<CollectContext, "serverInfo">,
): Promise<SignalReading> {
  const info = await context.serverInfo();
  if (!info) return { status: "failed" };
  const connection = info.connection;
  if (!connection.tlsVersion) return { status: "unsupported" };

  return {
    status: "ok",
    value: {
      ...connection,
      ja3Hash: info.botManagement?.ja3Hash ?? null,
      ja4: info.botManagement?.ja4 ?? null,
    },
    summary: {
      key: "tls",
      params: { tls: connection.tlsVersion, http: connection.httpProtocol ?? "?" },
    },
  };
}
