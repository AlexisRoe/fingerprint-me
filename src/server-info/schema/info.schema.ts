import {
  MAX_INFO_HEADERS,
  MAX_INFO_TEXT_LENGTH,
  PREFIX_64_PATTERN,
} from "@/server-info/constants/server-info.constants";
import type {
  BotManagementInfo,
  ClientHintsInfo,
  ConnectionInfo,
  InfoResponse,
  IpInfo,
  LocationInfo,
  NetworkInfo,
} from "@/shared/types/api.types";

/** Thrown inside the parser when a field is invalid; never leaves this module. */
class InvalidInfo extends Error {}

/** A plain object, or a failure. */
function object(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new InvalidInfo();
  return value as Record<string, unknown>;
}

/** A bounded string or `null`. */
function text(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== "string" || value.length > MAX_INFO_TEXT_LENGTH) throw new InvalidInfo();
  return value;
}

/** A finite number or `null`. */
function number(value: unknown): number | null {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) throw new InvalidInfo();
  return value;
}

/** A boolean or `null`. */
function flag(value: unknown): boolean | null {
  if (value === null) return null;
  if (typeof value !== "boolean") throw new InvalidInfo();
  return value;
}

/** Reads the listed fields of an object with one field parser. */
function fields<K extends string, T>(
  value: unknown,
  keys: readonly K[],
  parse: (field: unknown) => T,
): Record<K, T> {
  const source = object(value);
  return Object.fromEntries(keys.map((key) => [key, parse(source[key])])) as Record<K, T>;
}

function parseIp(value: unknown): IpInfo {
  const source = object(value);
  const version = source.version;
  if (version !== null && version !== 4 && version !== 6) throw new InvalidInfo();
  const prefix64 = text(source.prefix64);
  if (prefix64 !== null && !PREFIX_64_PATTERN.test(prefix64)) throw new InvalidInfo();
  return { address: text(source.address), version, prefix64, reverseDns: text(source.reverseDns) };
}

function parseLocation(value: unknown): LocationInfo {
  const source = object(value);
  return {
    ...fields(
      source,
      [
        "continent",
        "country",
        "region",
        "regionCode",
        "city",
        "postalCode",
        "metroCode",
        "timezone",
      ],
      text,
    ),
    isEuCountry: flag(source.isEuCountry),
    latitude: number(source.latitude),
    longitude: number(source.longitude),
  };
}

function parseNetwork(value: unknown): NetworkInfo {
  const source = object(value);
  return {
    ...fields(source, ["asn", "clientTcpRtt", "clientQuicRtt"], number),
    ...fields(source, ["asOrganization", "colo"], text),
    isHostingAsn: flag(source.isHostingAsn),
  };
}

function parseConnection(value: unknown): ConnectionInfo {
  const source = object(value);
  return {
    ...fields(
      source,
      [
        "httpProtocol",
        "tlsVersion",
        "tlsCipher",
        "tlsClientCiphersSha1",
        "tlsClientExtensionsSha1",
        "tlsClientExtensionsSha1Le",
      ],
      text,
    ),
    tlsClientHelloLength: number(source.tlsClientHelloLength),
  };
}

function parseClientHints(value: unknown): ClientHintsInfo {
  return fields(
    value,
    [
      "brands",
      "mobile",
      "platform",
      "platformVersion",
      "fullVersionList",
      "architecture",
      "bitness",
      "model",
      "formFactors",
    ],
    text,
  );
}

function parseHeaders(value: unknown): Array<[name: string, value: string]> {
  if (!Array.isArray(value) || value.length > MAX_INFO_HEADERS) throw new InvalidInfo();
  return value.map((entry) => {
    if (!Array.isArray(entry) || entry.length !== 2) throw new InvalidInfo();
    const [name, headerValue] = entry.map(text);
    if (name === null || name === undefined || headerValue === null || headerValue === undefined) {
      throw new InvalidInfo();
    }
    return [name, headerValue];
  });
}

function parseBotManagement(value: unknown): BotManagementInfo | null {
  if (value === null) return null;
  const source = object(value);
  return {
    ...fields(source, ["ja3Hash", "ja4"], text),
    score: number(source.score),
    verifiedBot: flag(source.verifiedBot),
  };
}

/**
 * Validates what `/api/info` returned. The answer crosses the network, so it is untrusted: it must
 * have exactly the documented shape (`InfoResponse`), every text at most 2048 characters, numbers
 * finite, at most 100 headers. Returns a fresh object with only the known fields, or `null` when
 * anything is missing, of the wrong type or too large. Values are only ever rendered as text.
 *
 * @example
 * parseInfoResponse(await response.json()); // InfoResponse, or null
 */
export function parseInfoResponse(input: unknown): InfoResponse | null {
  try {
    const source = object(input);
    return {
      ip: parseIp(source.ip),
      location: parseLocation(source.location),
      network: parseNetwork(source.network),
      connection: parseConnection(source.connection),
      clientHints: parseClientHints(source.clientHints),
      headers: parseHeaders(source.headers),
      botManagement: parseBotManagement(source.botManagement ?? null),
    };
  } catch (error) {
    if (error instanceof InvalidInfo) return null;
    throw error;
  }
}
