/** A dotted-quad IPv4 address with every octet 0-255 and no leading zeros. */
const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

/** One IPv6 group: one to four hex digits. */
const IPV6_GROUP = /^[0-9a-f]{1,4}$/i;

/** Number of 16-bit groups in a full IPv6 address. */
const IPV6_GROUPS = 8;

/**
 * Expands an IPv6 address to its 32 hex nibbles, or returns `null` when it is not a valid address in
 * hex notation (embedded IPv4 notation and zone ids are not accepted; Cloudflare never sends them).
 */
function ipv6Nibbles(address: string): string | null {
  const halves = address.split("::");
  if (halves.length > 2) return null;

  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = IPV6_GROUPS - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;

  const groups = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill("0"), ...tail];
  if (!groups.every((group) => IPV6_GROUP.test(group))) return null;

  return groups.map((group) => group.toLowerCase().padStart(4, "0")).join("");
}

/**
 * Builds the reverse DNS (PTR) query name for an IP address: `4.3.2.1.in-addr.arpa` for IPv4, the 32
 * reversed nibbles plus `.ip6.arpa` for IPv6. Returns `null` for anything that is not a valid IP, so
 * untrusted input can never shape the query (no injection into the DNS name).
 *
 * @example
 * toPtrName("192.0.2.10"); // "10.2.0.192.in-addr.arpa"
 * toPtrName("2001:db8::1"); // "1.0.0.0. … .8.b.d.0.1.0.0.2.ip6.arpa"
 * toPtrName("example.com"); // null
 */
export function toPtrName(address: string): string | null {
  if (IPV4.test(address)) return `${address.split(".").reverse().join(".")}.in-addr.arpa`;
  if (!address.includes(":")) return null;

  const nibbles = ipv6Nibbles(address);
  return nibbles ? `${[...nibbles].reverse().join(".")}.ip6.arpa` : null;
}

/**
 * The IP version of an address, or `null` when it is not a valid IPv4 or IPv6 address.
 *
 * @example
 * ipVersion("192.0.2.10"); // 4
 * ipVersion("::1"); // 6
 */
export function ipVersion(address: string): 4 | 6 | null {
  if (IPV4.test(address)) return 4;
  return address.includes(":") && ipv6Nibbles(address) ? 6 : null;
}

/** 16-bit groups that make up an IPv6 network prefix of /64 (the part an ISP assigns to one line). */
const PREFIX_64_GROUPS = 4;

/**
 * The /64 network an IPv6 address belongs to, written as its first four groups without leading zeros
 * plus `::/64`, or `null` for IPv4 and anything that is not a valid IPv6 address. An ISP gives one
 * home or phone line one /64, and browsers rotate only the last 64 bits (privacy addresses), so the
 * prefix stays the same for a line while the address changes daily.
 *
 * @example
 * ipv6Prefix64("2003:e1:5f2a:9b00::1"); // "2003:e1:5f2a:9b00::/64"
 * ipv6Prefix64("192.0.2.10"); // null
 */
export function ipv6Prefix64(address: string): string | null {
  const nibbles = address.includes(":") ? ipv6Nibbles(address) : null;
  if (!nibbles) return null;
  const groups = nibbles.match(/.{4}/g)?.slice(0, PREFIX_64_GROUPS) ?? [];
  return `${groups.map((group) => group.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}
