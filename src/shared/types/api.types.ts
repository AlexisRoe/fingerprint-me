/**
 * What the edge worker's `GET /api/info` returns: everything the server side of the connection can see
 * about the request, echoed back once and never stored. Every field is `null` when Cloudflare did not
 * provide it (local development, other plans, missing header). Shared by the worker (`edge/`), which
 * builds it, and the app, which validates it before use.
 */
export interface InfoResponse {
  /** The visitor's IP address as Cloudflare saw it. */
  ip: IpInfo;
  /** Approximate location derived from the IP address (about city level). */
  location: LocationInfo;
  /** The visitor's network and the Cloudflare data centre that answered. */
  network: NetworkInfo;
  /** How the connection was made (HTTP and TLS details). */
  connection: ConnectionInfo;
  /** User-Agent Client Hints sent as `Sec-CH-UA-*` request headers. */
  clientHints: ClientHintsInfo;
  /**
   * All request headers as `[lowercase name, value]` pairs, sorted by name, without credentials
   * (cookies, authorization) and Cloudflare Access tokens.
   */
  headers: Array<[name: string, value: string]>;
  /** Bot Management signals; `null` unless the zone has Cloudflare Enterprise Bot Management. */
  botManagement: BotManagementInfo | null;
}

/** The visitor's IP address. */
export interface IpInfo {
  /** The address, e.g. `"192.0.2.10"` or `"2001:db8::1"`. */
  address: string | null;
  /** Whether the request came over IPv4 or IPv6. */
  version: 4 | 6 | null;
  /**
   * The /64 network of an IPv6 address, e.g. `"2003:e1:5f2a:9b00::/64"`: one ISP line, stable while
   * the browser rotates the rest of the address. `null` for IPv4.
   */
  prefix64: string | null;
  /** The host name the address's reverse DNS entry names, e.g. `"p5b0.dip0.t-ipconnect.de"`. */
  reverseDns: string | null;
}

/** Location derived from the IP address by Cloudflare. */
export interface LocationInfo {
  /** Two-letter continent code, e.g. `"EU"`. */
  continent: string | null;
  /** ISO 3166-1 alpha-2 country code, e.g. `"DE"`. */
  country: string | null;
  /** Whether the country is in the European Union. */
  isEuCountry: boolean | null;
  /** Region name, e.g. `"Berlin"`. */
  region: string | null;
  /** ISO 3166-2 region code, e.g. `"BE"`. */
  regionCode: string | null;
  /** City name. */
  city: string | null;
  /** Postal code. */
  postalCode: string | null;
  /** US metro (DMA) code. */
  metroCode: string | null;
  /** Latitude in degrees. */
  latitude: number | null;
  /** Longitude in degrees. */
  longitude: number | null;
  /** IANA time zone of the location, e.g. `"Europe/Berlin"`. */
  timezone: string | null;
}

/** The visitor's network and the answering data centre. */
export interface NetworkInfo {
  /** Autonomous system number of the visitor's network, e.g. `3320`. */
  asn: number | null;
  /** Name of the organisation running that network, e.g. `"Deutsche Telekom AG"`. */
  asOrganization: string | null;
  /**
   * Whether the network belongs to a well-known hosting or cloud provider, which suggests a VPN, proxy
   * or bot rather than a home or mobile connection. `null` when the ASN is unknown.
   */
  isHostingAsn: boolean | null;
  /** IATA code of the Cloudflare data centre that answered, e.g. `"FRA"`. */
  colo: string | null;
  /** Round-trip time of the TCP connection to Cloudflare, in milliseconds. */
  clientTcpRtt: number | null;
  /** Round-trip time of the QUIC (HTTP/3) connection to Cloudflare, in milliseconds. */
  clientQuicRtt: number | null;
}

/** How the visitor's browser connected. */
export interface ConnectionInfo {
  /** HTTP version, e.g. `"HTTP/2"` or `"HTTP/3"`. */
  httpProtocol: string | null;
  /** TLS version, e.g. `"TLSv1.3"`. */
  tlsVersion: string | null;
  /** Negotiated TLS cipher, e.g. `"AEAD-AES128-GCM-SHA256"`. */
  tlsCipher: string | null;
  /** Length of the TLS ClientHello in bytes. */
  tlsClientHelloLength: number | null;
  /** SHA-1 (base64) of the cipher suites the browser offered: a fingerprint of its TLS library. */
  tlsClientCiphersSha1: string | null;
  /** SHA-1 (base64) of the TLS extensions the browser sent, in order. */
  tlsClientExtensionsSha1: string | null;
  /** Like `tlsClientExtensionsSha1`, but over the extensions sorted, so randomised order does not matter. */
  tlsClientExtensionsSha1Le: string | null;
}

/** User-Agent Client Hints as received in request headers (Chromium browsers only). */
export interface ClientHintsInfo {
  /** `Sec-CH-UA`: brand list with major versions. */
  brands: string | null;
  /** `Sec-CH-UA-Mobile`: `"?1"` on phones. */
  mobile: string | null;
  /** `Sec-CH-UA-Platform`, e.g. `"macOS"`. */
  platform: string | null;
  /** `Sec-CH-UA-Platform-Version`. */
  platformVersion: string | null;
  /** `Sec-CH-UA-Full-Version-List`: brands with full versions. */
  fullVersionList: string | null;
  /** `Sec-CH-UA-Arch`, e.g. `"arm"`. */
  architecture: string | null;
  /** `Sec-CH-UA-Bitness`, e.g. `"64"`. */
  bitness: string | null;
  /** `Sec-CH-UA-Model`: the device model on Android. */
  model: string | null;
  /** `Sec-CH-UA-Form-Factors`, e.g. `"Desktop"`. */
  formFactors: string | null;
}

/** Cloudflare Enterprise Bot Management signals. */
export interface BotManagementInfo {
  /** Likelihood the request is human, 1 (bot) to 99 (human). */
  score: number | null;
  /** Whether Cloudflare verified the client as a known good bot. */
  verifiedBot: boolean | null;
  /** JA3 TLS fingerprint hash. */
  ja3Hash: string | null;
  /** JA4 TLS fingerprint. */
  ja4: string | null;
}

/**
 * What `GET /api/css/<token>/result` returns: the probe hits the browser's CSS caused, by test, each
 * with the values that matched (e.g. `{ "grid": ["yes"], "color-scheme": ["dark"] }`). Returned once;
 * the session is forgotten right after.
 */
export interface CssProbeResultResponse {
  /** Matched values per test identifier, only for tests that had hits. */
  hits: Record<string, string[]>;
}

/** Body of every error response of the edge API; deliberately carries no internals. */
export interface ApiErrorResponse {
  /**
   * Machine-readable reason. `forbidden` (403) answers a request another website made the browser
   * send (`Sec-Fetch-Site`); `too_many_requests` (429, with `Retry-After`) answers an IP over the rate
   * limit. `edge_unavailable` only comes from the local dev server when the worker is not running
   * (`npm run dev:interface` alone).
   */
  error:
    | "not_found"
    | "method_not_allowed"
    | "forbidden"
    | "too_many_requests"
    | "internal_error"
    | "edge_unavailable";
}
