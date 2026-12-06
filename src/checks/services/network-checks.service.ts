import { RTT_GAP_THRESHOLD_MS } from "@/checks/constants/checks.constants";
import type { CheckFinding, CheckInput } from "@/checks/types/check.types";
import { formatUtcOffset, zoneOffsetMinutes } from "@/checks/utils/check-text.utils";
import { canonicalIp, isLocalIp } from "@/checks/utils/ip-address.utils";
import { readingValue } from "@/signals/utils/reading-value.utils";

/** The finding when a check lacks the data it compares. */
const NOT_ENOUGH_DATA: CheckFinding = { outcome: "unknown", message: "notEnoughData" };

/** A list of strings from a raw reading, or `null` when it is not one. */
function stringList(value: unknown): string[] | null {
  return Array.isArray(value) && value.every((item) => typeof item === "string") ? value : null;
}

/** A string field of a raw reading object, or `null`. */
function textField(value: unknown, field: string): string | null {
  if (typeof value !== "object" || value === null) return null;
  const text = (value as Record<string, unknown>)[field];
  return typeof text === "string" && text !== "" ? text : null;
}

/**
 * Whether the public address WebRTC reveals (via STUN) is the one the server sees. Another address
 * of the same IP version means a VPN or proxy leaks the real one (`mismatch`); only addresses of the
 * other IP version cannot be compared (`info`); no public address at all is `consistent`. A local
 * server address (local development) cannot be compared (`unknown`).
 *
 * @example
 * checkWebRtcLeak({ results, serverInfo, now: new Date() });
 */
export function checkWebRtcLeak({ results, serverInfo }: CheckInput): CheckFinding {
  const server = canonicalIp(serverInfo?.ip.address ?? "");
  const webrtc = readingValue(results, "webrtc");
  const published = stringList(
    (webrtc as { publicAddresses?: unknown } | undefined)?.publicAddresses,
  );
  if (!server || !published || isLocalIp(server)) return NOT_ENOUGH_DATA;
  const addresses = published.flatMap((address) => canonicalIp(address) ?? []);
  if (addresses.length === 0) return { outcome: "consistent", message: "webrtcHidden" };

  const sameVersion = addresses.filter((address) => address.version === server.version);
  if (sameVersion.length === 0) {
    return {
      outcome: "info",
      message: "webrtcOtherVersion",
      params: { webrtcVersion: addresses[0]?.version ?? "?", httpVersion: server.version },
    };
  }
  const shown = serverInfo?.ip.address ?? "";
  if (sameVersion.some((address) => address.address === server.address)) {
    return { outcome: "consistent", message: "webrtcSame", params: { address: shown } };
  }
  const leaked =
    published.find((address) => canonicalIp(address)?.version === server.version) ?? "";
  return {
    outcome: "mismatch",
    message: "webrtcDifferent",
    params: { webrtc: leaked, address: shown },
  };
}

/**
 * Whether the device clock's time zone has the same UTC offset as the time zone of the IP address's
 * location (different zone names with the same offset, e.g. Berlin and Paris, are consistent).
 *
 * @example
 * checkTimezone({ results, serverInfo, now: new Date() });
 */
export function checkTimezone({ results, serverInfo, now }: CheckInput): CheckFinding {
  const ipZone = serverInfo?.location.timezone ?? null;
  const browserZone = textField(readingValue(results, "timezone"), "timeZone");
  if (!ipZone || !browserZone) return NOT_ENOUGH_DATA;
  const ipOffset = zoneOffsetMinutes(ipZone, now);
  const browserOffset = zoneOffsetMinutes(browserZone, now);
  if (ipOffset === null || browserOffset === null) return NOT_ENOUGH_DATA;

  if (ipOffset === browserOffset) {
    return {
      outcome: "consistent",
      message: "timezoneSame",
      params: { browser: browserZone, ip: ipZone },
    };
  }
  return {
    outcome: "mismatch",
    message: "timezoneDifferent",
    params: {
      browser: browserZone,
      browserOffset: formatUtcOffset(browserOffset),
      ip: ipZone,
      ipOffset: formatUtcOffset(ipOffset),
    },
  };
}

/**
 * Whether the IP address belongs to a hosting or cloud provider (`mismatch`: VPNs, proxies and bots
 * live there) or to a home or mobile network (`consistent`).
 *
 * @example
 * checkHostingNetwork({ results, serverInfo, now: new Date() });
 */
export function checkHostingNetwork({ serverInfo }: CheckInput): CheckFinding {
  const network = serverInfo?.network;
  if (!network || network.isHostingAsn === null) return NOT_ENOUGH_DATA;
  const organisation = network.asOrganization ?? (network.asn === null ? "?" : `AS${network.asn}`);
  return network.isHostingAsn
    ? { outcome: "mismatch", message: "hostingYes", params: { organisation } }
    : { outcome: "consistent", message: "hostingNo", params: { organisation } };
}

/**
 * Whether one of the browser's languages names the region the IP address is in (`de-DE` in
 * Germany). Never a mismatch: travellers and expats differ all the time, so a difference is `info`.
 *
 * @example
 * checkCountryLanguage({ results, serverInfo, now: new Date() });
 */
export function checkCountryLanguage({ results, serverInfo }: CheckInput): CheckFinding {
  const country = serverInfo?.location.country?.toUpperCase() ?? null;
  const languages = stringList(readingValue(results, "languages"));
  if (!country || !languages || languages.length === 0) return NOT_ENOUGH_DATA;
  const regions = [
    ...new Set(
      languages.flatMap((tag) => {
        const region = tag.split("-").find((part, index) => index > 0 && /^[a-z]{2}$/i.test(part));
        return region ? [region.toUpperCase()] : [];
      }),
    ),
  ];

  if (regions.includes(country))
    return { outcome: "consistent", message: "countrySame", params: { country } };
  if (regions.length === 0)
    return { outcome: "info", message: "countryNoRegion", params: { country } };
  return {
    outcome: "info",
    message: "countryDifferent",
    params: { country, regions: regions.join(", ") },
  };
}

/**
 * Whether the page waited for `/api/info` about as long as the round trip Cloudflare measured on the
 * same connection. Cloudflare's measurement ends at whatever opened the connection; behind a proxy
 * that is the proxy, while the page waits for the whole way, so a gap above `RTT_GAP_THRESHOLD_MS` is
 * a hint (`info`, as a busy page can also add time). VPNs tunnel the whole connection and show no gap.
 *
 * @example
 * checkRttGap({ results, serverInfo, now: new Date(), gpuTiming: null });
 */
export function checkRttGap(input: CheckInput): CheckFinding {
  const value = readingValue(input.results, "rtt");
  const { rtt, browserRtt } =
    typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  if (typeof rtt !== "number" || typeof browserRtt !== "number" || rtt < 0 || browserRtt < 0) {
    return { outcome: "unknown", message: "notEnoughData" };
  }
  const params = { edge: rtt, browser: browserRtt };
  return browserRtt - rtt > RTT_GAP_THRESHOLD_MS
    ? { outcome: "info", message: "rttGap", params }
    : { outcome: "consistent", message: "rttClose", params };
}
