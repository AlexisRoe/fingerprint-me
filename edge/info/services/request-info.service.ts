import {
  HIDDEN_HEADER_NAMES,
  HIDDEN_HEADER_PREFIXES,
  HOSTING_ASNS,
  MAX_ECHOED_HEADERS,
  MAX_HEADER_VALUE_LENGTH,
} from "@edge/info/constants/info.constants";
import { ipVersion, ipv6Prefix64 } from "@edge/reverse-dns/services/ptr-name.service";
import type { BotManagementInfo, InfoResponse } from "@/shared/types/api.types";

/** Cloudflare's `request.cf` object as far as this service relies on it: any field may be missing. */
export type CfProperties = Readonly<Record<string, unknown>>;

/** A string field of `cf`, or `null` when missing or of another type. */
function text(source: CfProperties | undefined, key: string): string | null {
  const value = source?.[key];
  return typeof value === "string" && value !== "" ? value : null;
}

/** A finite number field of `cf` (numeric strings such as `latitude: "52.52"` included), or `null`. */
function number(source: CfProperties | undefined, key: string): number | null {
  const value = source?.[key];
  const parsed = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : null;
}

/** A boolean field of `cf` (`"1"`/`"0"` strings included, as Cloudflare sends `isEUCountry`). */
function flag(source: CfProperties | undefined, key: string): boolean | null {
  const value = source?.[key];
  if (typeof value === "boolean") return value;
  if (value === "1") return true;
  if (value === "0") return false;
  return null;
}

/** Whether a header must not be echoed (credentials, access tokens). */
function isHidden(name: string): boolean {
  return (
    HIDDEN_HEADER_NAMES.has(name) ||
    HIDDEN_HEADER_PREFIXES.some((prefix) => name.startsWith(prefix))
  );
}

/** The request headers that may be echoed, sorted by name, capped in count and value length. */
function echoedHeaders(headers: Headers): Array<[string, string]> {
  return [...headers]
    .filter(([name]) => !isHidden(name))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(0, MAX_ECHOED_HEADERS)
    .map(([name, value]) => [
      name,
      value.length > MAX_HEADER_VALUE_LENGTH
        ? `${value.slice(0, MAX_HEADER_VALUE_LENGTH)}…`
        : value,
    ]);
}

/** Bot Management fields, or `null` when the zone has no Enterprise Bot Management. */
function botManagement(cf: CfProperties | undefined): BotManagementInfo | null {
  const raw = cf?.botManagement;
  if (typeof raw !== "object" || raw === null) return null;
  const bot = raw as CfProperties;

  return {
    score: number(bot, "score"),
    verifiedBot: flag(bot, "verifiedBot"),
    ja3Hash: text(bot, "ja3Hash"),
    ja4: text(bot, "ja4"),
  };
}

/**
 * Builds the `GET /api/info` answer from what Cloudflare knows about a request: the visitor's IP,
 * IP-based location, network, TLS and HTTP details, client hints and headers. Pure: it reads only its
 * arguments, stores nothing and never throws for missing or oddly typed `cf` fields (they become
 * `null`), because `cf` differs between plans and is absent in local development.
 *
 * @param request The incoming request; its headers are echoed without credentials.
 * @param cf Cloudflare's `request.cf`, or `undefined` outside Cloudflare.
 * @param reverseDns Host name of the IP's reverse DNS entry, looked up by the caller.
 * @example
 * buildRequestInfo(request, request.cf, await lookupPtr(toPtrName(ip)));
 */
export function buildRequestInfo(
  request: Request,
  cf: CfProperties | undefined,
  reverseDns: string | null,
): InfoResponse {
  const headers = request.headers;
  const address = headers.get("cf-connecting-ip");
  const asn = number(cf, "asn");
  const version = address ? ipVersion(address) : null;

  return {
    ip: {
      address: address && version ? address : null,
      version,
      prefix64: address && version === 6 ? ipv6Prefix64(address) : null,
      reverseDns,
    },
    location: {
      continent: text(cf, "continent"),
      country: text(cf, "country"),
      isEuCountry: flag(cf, "isEUCountry"),
      region: text(cf, "region"),
      regionCode: text(cf, "regionCode"),
      city: text(cf, "city"),
      postalCode: text(cf, "postalCode"),
      metroCode: text(cf, "metroCode"),
      latitude: number(cf, "latitude"),
      longitude: number(cf, "longitude"),
      timezone: text(cf, "timezone"),
    },
    network: {
      asn,
      asOrganization: text(cf, "asOrganization"),
      isHostingAsn: asn === null ? null : HOSTING_ASNS.has(asn),
      colo: text(cf, "colo"),
      clientTcpRtt: number(cf, "clientTcpRtt"),
      clientQuicRtt: number(cf, "clientQuicRtt"),
    },
    connection: {
      httpProtocol: text(cf, "httpProtocol"),
      tlsVersion: text(cf, "tlsVersion"),
      tlsCipher: text(cf, "tlsCipher"),
      tlsClientHelloLength: number(cf, "tlsClientHelloLength"),
      tlsClientCiphersSha1: text(cf, "tlsClientCiphersSha1"),
      tlsClientExtensionsSha1: text(cf, "tlsClientExtensionsSha1"),
      tlsClientExtensionsSha1Le: text(cf, "tlsClientExtensionsSha1Le"),
    },
    clientHints: {
      brands: headers.get("sec-ch-ua"),
      mobile: headers.get("sec-ch-ua-mobile"),
      platform: headers.get("sec-ch-ua-platform"),
      platformVersion: headers.get("sec-ch-ua-platform-version"),
      fullVersionList: headers.get("sec-ch-ua-full-version-list"),
      architecture: headers.get("sec-ch-ua-arch"),
      bitness: headers.get("sec-ch-ua-bitness"),
      model: headers.get("sec-ch-ua-model"),
      formFactors: headers.get("sec-ch-ua-form-factors"),
    },
    headers: echoedHeaders(headers),
    botManagement: botManagement(cf),
  };
}
