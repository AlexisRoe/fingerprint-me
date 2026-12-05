/**
 * Request headers never echoed back: credentials and Cloudflare Access tokens. Echoing them would let
 * a script on the page read an `HttpOnly` cookie or a token it otherwise cannot see.
 */
export const HIDDEN_HEADER_NAMES: ReadonlySet<string> = new Set([
  "cookie",
  "authorization",
  "proxy-authorization",
]);

/** Prefixes of further hidden headers (Cloudflare Access sends its tokens under `cf-access-*`). */
export const HIDDEN_HEADER_PREFIXES: readonly string[] = ["cf-access-"];

/** Most headers echoed; a real browser sends about 20, more would only bloat the response. */
export const MAX_ECHOED_HEADERS = 100;

/** Longest header value echoed, in characters; longer values are cut and end with `…`. */
export const MAX_HEADER_VALUE_LENGTH = 2048;

/**
 * Autonomous systems of well-known hosting and cloud providers and of networks mostly used by VPN
 * services. A visitor on one of them is likely behind a VPN, proxy or automation rather than on a home
 * or mobile line. Deliberately short and coarse: a hint for the consistency checks, not a verdict.
 */
export const HOSTING_ASNS: ReadonlySet<number> = new Set([
  13335, // Cloudflare (WARP)
  14061, // DigitalOcean
  14618, // Amazon AWS
  16509, // Amazon AWS
  15169, // Google
  396982, // Google Cloud
  8075, // Microsoft Azure
  31898, // Oracle Cloud
  24940, // Hetzner
  213230, // Hetzner Cloud
  16276, // OVHcloud
  12876, // Scaleway
  51167, // Contabo
  63949, // Akamai Linode
  20473, // Vultr (Choopa)
  60781, // Leaseweb
  28753, // Leaseweb
  9009, // M247 (many VPN exits)
  60068, // Datacamp / CDN77 (many VPN exits)
  212238, // Datacamp
  45102, // Alibaba Cloud
  132203, // Tencent Cloud
]);
