import type { CanonicalIp } from "@/checks/types/check.types";

/** IPv4 dotted quad. */
const IPV4_PATTERN = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

/** Prefix of an IPv4 address written as IPv6 (`::ffff:192.0.2.1`). */
const IPV4_MAPPED_PREFIX = "::ffff:";

/** Number of 16-bit groups in an IPv6 address. */
const IPV6_GROUPS = 8;

/** An IPv6 address as eight 4-digit lowercase groups, or `null` when it is not one. */
function expandIpv6(address: string): string | null {
  if (!/^[0-9a-f:]+$/i.test(address) || (address.match(/::/g) ?? []).length > 1) return null;
  const [head = "", tail] = address.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const missing = IPV6_GROUPS - left.length - right.length;
  if (tail === undefined ? missing !== 0 : missing < 1) return null;
  const groups = [...left, ...Array<string>(Math.max(0, missing)).fill("0"), ...right];
  if (groups.some((group) => group.length === 0 || group.length > 4)) return null;
  return groups.map((group) => group.toLowerCase().padStart(4, "0")).join(":");
}

/**
 * An IP address in one comparable form (IPv4 as is, IPv6 fully expanded and lowercase, IPv4-mapped
 * IPv6 as IPv4), with its version; `null` for anything that is not an IP address.
 *
 * @example
 * canonicalIp("2001:DB8::1"); // { address: "2001:0db8:0000:…:0001", version: 6 }
 * canonicalIp("::ffff:192.0.2.1"); // { address: "192.0.2.1", version: 4 }
 */
export function canonicalIp(address: string): CanonicalIp | null {
  const trimmed = address.trim().toLowerCase();
  if (IPV4_PATTERN.test(trimmed)) return { address: trimmed, version: 4 };
  if (
    trimmed.startsWith(IPV4_MAPPED_PREFIX) &&
    IPV4_PATTERN.test(trimmed.slice(IPV4_MAPPED_PREFIX.length))
  ) {
    return { address: trimmed.slice(IPV4_MAPPED_PREFIX.length), version: 4 };
  }
  const expanded = expandIpv6(trimmed);
  return expanded ? { address: expanded, version: 6 } : null;
}

/** IPv4 ranges that never reach the public internet: loopback, private, link-local, carrier NAT. */
const LOCAL_IPV4 = [
  /^10\./,
  /^127\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
];

/** IPv6 ranges that never reach the public internet: unspecified, loopback, unique local, link-local. */
const LOCAL_IPV6 = [/^0000:0000:0000:0000:0000:0000:0000:000[01]$/, /^f[cd]/, /^fe[89ab]/];

/**
 * Whether an address is on a local network or the device itself (loopback, private, link-local),
 * as the server sees it in local development, so it cannot be compared with a public address.
 *
 * @example
 * isLocalIp(canonicalIp("::1")); // true
 * isLocalIp(canonicalIp("2003:e1::1")); // false
 */
export function isLocalIp(ip: CanonicalIp): boolean {
  const ranges = ip.version === 4 ? LOCAL_IPV4 : LOCAL_IPV6;
  return ranges.some((range) => range.test(ip.address));
}
