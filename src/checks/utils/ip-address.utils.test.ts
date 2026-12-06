import { describe, expect, it } from "vitest";
import { canonicalIp, isLocalIp } from "@/checks/utils/ip-address.utils";

describe("canonicalIp", () => {
  it.each([
    ["192.0.2.10", { address: "192.0.2.10", version: 4 }],
    [" 192.0.2.10 ", { address: "192.0.2.10", version: 4 }],
    ["::ffff:192.0.2.10", { address: "192.0.2.10", version: 4 }],
    ["2003:E1:5F2A:1200::1", { address: "2003:00e1:5f2a:1200:0000:0000:0000:0001", version: 6 }],
    [
      "2003:e1:5f2a:1200:0:0:0:1",
      { address: "2003:00e1:5f2a:1200:0000:0000:0000:0001", version: 6 },
    ],
    ["::1", { address: "0000:0000:0000:0000:0000:0000:0000:0001", version: 6 }],
    ["fe80::", { address: "fe80:0000:0000:0000:0000:0000:0000:0000", version: 6 }],
  ])("reads %j", (input, expected) => {
    expect(canonicalIp(input)).toEqual(expected);
  });

  it("makes differently written forms of one address equal", () => {
    expect(canonicalIp("2001:db8::1")).toEqual(canonicalIp("2001:0DB8:0:0:0:0:0:1"));
  });

  it.each([
    "",
    "256.0.0.1",
    "192.0.2",
    "01.2.3.4x",
    "2001:db8::1::2",
    "2001:db8:1:2:3:4:5:6:7",
    "2001:db8:12345::1",
    "1:2:3:4:5:6:7",
    "host.local",
    "<script>",
    "1.2.3.4; rm -rf /",
  ])("rejects %j", (input) => {
    expect(canonicalIp(input)).toBeNull();
  });
});

describe("isLocalIp", () => {
  it.each([
    ["::1", true],
    ["::", true],
    ["fd00::1", true],
    ["fc12::1", true],
    ["fe80::1", true],
    ["127.0.0.1", true],
    ["10.1.2.3", true],
    ["172.16.0.1", true],
    ["172.31.255.255", true],
    ["192.168.1.20", true],
    ["169.254.10.1", true],
    ["100.64.0.1", true],
    ["0.0.0.0", true],
    ["172.32.0.1", false],
    ["100.128.0.1", false],
    ["192.0.2.10", false],
    ["2003:e1::1", false],
    ["2001:db8::1", false],
  ])("%s is local: %s", (address, expected) => {
    const ip = canonicalIp(address);
    expect(ip).not.toBeNull();
    if (ip) expect(isLocalIp(ip)).toBe(expected);
  });
});
