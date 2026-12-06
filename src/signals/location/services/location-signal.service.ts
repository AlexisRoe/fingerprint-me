import type { CollectContext, SignalReading } from "@/signals/types/signal.types";

/**
 * The approximate location Cloudflare derives from the IP address (city level, no GPS, the browser is
 * not asked). The card shows "Berlin, DE", or only the country when the city is unknown. `failed` when
 * the server could not be asked, `unsupported` when it knew no location.
 *
 * @example
 * await collectLocation({ serverInfo: createServerInfoLoader() });
 */
export async function collectLocation(
  context: Pick<CollectContext, "serverInfo">,
): Promise<SignalReading> {
  const info = await context.serverInfo();
  if (!info) return { status: "failed" };
  const { city, region, country, timezone, latitude, longitude } = info.location;
  if (!country) return { status: "unsupported" };

  return {
    status: "ok",
    value: { city, region, country, timezone, latitude, longitude },
    summary: city
      ? { key: "location", params: { city, country } }
      : { key: "locationCountry", params: { country } },
  };
}
