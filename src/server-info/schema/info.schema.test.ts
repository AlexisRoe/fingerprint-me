import { describe, expect, it } from "vitest";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import { parseInfoResponse } from "@/server-info/schema/info.schema";
import type { InfoResponse } from "@/shared/types/api.types";

/** A deep copy of the fixture with `change` applied; invalid values are cast `as never` on purpose. */
function variant(change: (info: InfoResponse) => void): unknown {
  const copy = structuredClone(INFO_GERMAN_HOME_LINE);
  change(copy);
  return copy;
}

describe("parseInfoResponse", () => {
  it("accepts a valid answer", () => {
    expect(parseInfoResponse(structuredClone(INFO_GERMAN_HOME_LINE))).toEqual(
      INFO_GERMAN_HOME_LINE,
    );
  });

  it("accepts an answer where Cloudflare provided nothing", () => {
    const empty = variant((info) => {
      for (const section of [info.location, info.network, info.connection, info.clientHints]) {
        for (const key of Object.keys(section))
          (section as unknown as Record<string, unknown>)[key] = null;
      }
      info.ip = { address: null, version: null, prefix64: null, reverseDns: null } as never;
      info.headers = [] as never;
    });

    expect(parseInfoResponse(empty)?.ip.address).toBeNull();
  });

  it("accepts Bot Management data", () => {
    const withBots = variant((info) => {
      info.botManagement = { score: 87, verifiedBot: false, ja3Hash: "abc", ja4: "t13d" } as never;
    });

    expect(parseInfoResponse(withBots)?.botManagement).toEqual({
      score: 87,
      verifiedBot: false,
      ja3Hash: "abc",
      ja4: "t13d",
    });
  });

  it("drops unknown fields", () => {
    const extra = variant((info) => {
      Object.assign(info, { injected: "<script>" });
      Object.assign(info.ip, { extra: 1 });
    });

    expect(parseInfoResponse(extra)).toEqual(INFO_GERMAN_HOME_LINE);
  });

  it.each([
    ["not an object", "<html>Not found</html>"],
    ["null", null],
    ["an array", []],
    ["a missing section", variant((info) => Reflect.deleteProperty(info, "network"))],
    ["a missing field", variant((info) => Reflect.deleteProperty(info.ip, "address"))],
    [
      "a number as text",
      variant((info) => {
        info.ip.address = 192 as never;
      }),
    ],
    [
      "text as a number",
      variant((info) => {
        info.network.asn = "3320" as never;
      }),
    ],
    [
      "an infinite number",
      variant((info) => {
        info.location.latitude = Number.POSITIVE_INFINITY as never;
      }),
    ],
    [
      "a /64 prefix that is not an IPv6 network",
      variant((info) => {
        info.ip.prefix64 = "<img src=x onerror=alert(1)>" as never;
      }),
    ],
    [
      "a /64 prefix of another length",
      variant((info) => {
        info.ip.prefix64 = "2003:e1:5f2a::/48" as never;
      }),
    ],
    ["a missing /64 prefix field", variant((info) => Reflect.deleteProperty(info.ip, "prefix64"))],
    [
      "an unknown IP version",
      variant((info) => {
        info.ip.version = 5 as never;
      }),
    ],
    [
      "a string as a flag",
      variant((info) => {
        info.location.isEuCountry = "1" as never;
      }),
    ],
    [
      "an oversized text",
      variant((info) => {
        info.location.city = "x".repeat(2049) as never;
      }),
    ],
    [
      "too many headers",
      variant((info) => {
        info.headers = Array.from({ length: 101 }, () => ["a", "b"]) as never;
      }),
    ],
    [
      "a malformed header",
      variant((info) => {
        info.headers = [["a"]] as never;
      }),
    ],
    [
      "a header without a value",
      variant((info) => {
        info.headers = [["a", null]] as never;
      }),
    ],
    [
      "headers as an object",
      variant((info) => {
        info.headers = { a: "b" } as never;
      }),
    ],
    [
      "Bot Management as a string",
      variant((info) => {
        info.botManagement = "on" as never;
      }),
    ],
  ])("rejects %s", (_, input) => {
    expect(parseInfoResponse(input)).toBeNull();
  });

  it("keeps markup in values as plain text, unchanged", () => {
    const hostile = variant((info) => {
      info.network.asOrganization = "<img src=x onerror=alert(1)>" as never;
    });

    expect(parseInfoResponse(hostile)?.network.asOrganization).toBe("<img src=x onerror=alert(1)>");
  });
});
