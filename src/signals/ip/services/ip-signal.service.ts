import type { CollectContext, SignalReading } from "@/signals/types/signal.types";

/**
 * The visitor's IP address as the edge worker saw it, its IPv6 /64 network (the ISP line, stable while
 * the browser rotates the rest of the address), with its network (ASN, organisation, whether it
 * belongs to a hosting provider, which hints at a VPN) and reverse DNS name. The card shows e.g.
 * "2003:e1:5f2a:1200::1 · Deutsche Telekom AG". `failed` when the server could not be asked,
 * `unsupported` when it saw no address (local development).
 *
 * @example
 * await collectIp({ serverInfo: createServerInfoLoader() });
 */
export async function collectIp(
  context: Pick<CollectContext, "serverInfo">,
): Promise<SignalReading> {
  const info = await context.serverInfo();
  if (!info) return { status: "failed" };
  const { address, version, prefix64, reverseDns } = info.ip;
  if (!address) return { status: "unsupported" };
  const { asn, asOrganization, isHostingAsn } = info.network;

  return {
    status: "ok",
    value: { address, version, prefix64, reverseDns, asn, asOrganization, isHostingAsn },
    summary: asOrganization
      ? { key: "ip", params: { address, organisation: asOrganization } }
      : { key: "ipAddressOnly", params: { address } },
  };
}
