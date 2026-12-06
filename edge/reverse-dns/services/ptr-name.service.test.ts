import { ipVersion, ipv6Prefix64, toPtrName } from "@edge/reverse-dns/services/ptr-name.service";
import { describe, expect, it } from "vitest";

describe("toPtrName", () => {
  it.each([
    ["192.0.2.10", "10.2.0.192.in-addr.arpa"],
    ["0.0.0.0", "0.0.0.0.in-addr.arpa"],
    ["255.255.255.255", "255.255.255.255.in-addr.arpa"],
  ])("reverses the IPv4 address %s", (address, expected) => {
    expect(toPtrName(address)).toBe(expected);
  });

  it.each([
    ["2001:db8::1", "1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa"],
    [
      "2001:0DB8:0000:0000:0000:0000:0000:0001",
      "1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa",
    ],
    ["::1", `1.${"0.".repeat(31)}ip6.arpa`],
    ["::", `${"0.".repeat(32)}ip6.arpa`],
    ["fe80::", `${"0.".repeat(28)}0.8.e.f.ip6.arpa`],
  ])("expands and reverses the IPv6 address %s", (address, expected) => {
    expect(toPtrName(address)).toBe(expected);
  });

  it.each([
    ["an empty string", ""],
    ["a host name", "example.com"],
    ["an octet above 255", "256.1.1.1"],
    ["a leading zero", "01.1.1.1"],
    ["too few octets", "1.1.1"],
    ["too many octets", "1.1.1.1.1"],
    ["two double colons", "1::2::3"],
    ["too many IPv6 groups", "1:2:3:4:5:6:7:8:9"],
    ["too few IPv6 groups", "1:2:3"],
    ["a double colon that replaces nothing", "1:2:3:4::5:6:7:8"],
    ["an oversized IPv6 group", "12345::1"],
    ["a non-hex IPv6 group", "g::1"],
    ["embedded IPv4 notation", "::ffff:192.0.2.1"],
    ["a zone id", "fe80::1%eth0"],
    ["a DNS injection attempt", "1.1.1.1.evil.example"],
    ["a query injection attempt", "1.1.1.1&type=TXT"],
    ["a path traversal attempt", "../../etc/passwd"],
    ["a script payload", "<script>alert(1)</script>"],
  ])("rejects %s", (_, address) => {
    expect(toPtrName(address)).toBeNull();
  });
});

describe("ipVersion", () => {
  it.each([
    ["192.0.2.10", 4],
    ["2001:db8::1", 6],
    ["::1", 6],
    ["not an ip", null],
    ["1:2:3", null],
  ] as const)("classifies %s as %s", (address, expected) => {
    expect(ipVersion(address)).toBe(expected);
  });
});

describe("ipv6Prefix64", () => {
  it.each([
    ["2003:e1:5f2a:9b00::1", "2003:e1:5f2a:9b00::/64"],
    ["2003:00E1:5F2A:9B00:1c2d:3e4f:5a6b:7c8d", "2003:e1:5f2a:9b00::/64"],
    ["2001:db8::1", "2001:db8:0:0::/64"],
    ["::1", "0:0:0:0::/64"],
    ["fe80::", "fe80:0:0:0::/64"],
  ])("gives the household network of %s as %s", (address, prefix) => {
    expect(ipv6Prefix64(address)).toBe(prefix);
  });

  it("gives two privacy addresses of one connection the same prefix", () => {
    expect(ipv6Prefix64("2003:e1:5f2a:9b00:a1b2:c3d4:e5f6:1")).toBe(
      ipv6Prefix64("2003:e1:5f2a:9b00:9999:8888:7777:6666"),
    );
  });

  it.each([
    ["an IPv4 address", "192.0.2.10"],
    ["an empty string", ""],
    ["two double colons", "2001::db8::1"],
    ["too many groups", "1:2:3:4:5:6:7:8:9"],
    ["a group that is too long", "20031:e1::1"],
    ["embedded IPv4", "::ffff:192.0.2.10"],
    ["a zone id", "fe80::1%eth0"],
    ["a host name", "example.com"],
    ["a DNS injection", "2001:db8::1.evil.example"],
    ["a script payload", "<script>alert(1)</script>"],
  ])("is null for %s", (_, address) => {
    expect(ipv6Prefix64(address)).toBeNull();
  });
});
