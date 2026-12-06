import { describe, expect, it } from "vitest";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { InfoResponse } from "@/shared/types/api.types";
import { collectIp } from "@/signals/ip/services/ip-signal.service";

/** A context whose server answered `info`. */
const context = (info: InfoResponse | null) => ({ serverInfo: async () => info });

describe("collectIp", () => {
  it("reads the address, its network and reverse DNS", async () => {
    await expect(collectIp(context(INFO_GERMAN_HOME_LINE))).resolves.toEqual({
      status: "ok",
      value: {
        address: "2003:e1:5f2a:1200::1",
        version: 6,
        prefix64: "2003:e1:5f2a:1200::/64",
        reverseDns: "p200300e15f2a1200.dip0.t-ipconnect.de",
        asn: 3320,
        asOrganization: "Deutsche Telekom AG",
        isHostingAsn: false,
      },
      summary: {
        key: "ip",
        params: { address: "2003:e1:5f2a:1200::1", organisation: "Deutsche Telekom AG" },
      },
    });
  });

  it("shows the address alone when the network is unknown", async () => {
    const info = {
      ...INFO_GERMAN_HOME_LINE,
      network: { ...INFO_GERMAN_HOME_LINE.network, asOrganization: null },
    };

    const reading = await collectIp(context(info));

    expect(reading.status === "ok" && reading.summary).toEqual({
      key: "ipAddressOnly",
      params: { address: "2003:e1:5f2a:1200::1" },
    });
  });

  it("is unsupported when the server saw no address", async () => {
    const info = {
      ...INFO_GERMAN_HOME_LINE,
      ip: { address: null, version: null, prefix64: null, reverseDns: null },
    };

    await expect(collectIp(context(info))).resolves.toEqual({ status: "unsupported" });
  });

  it("fails when the server could not be asked", async () => {
    await expect(collectIp(context(null))).resolves.toEqual({ status: "failed" });
  });
});
