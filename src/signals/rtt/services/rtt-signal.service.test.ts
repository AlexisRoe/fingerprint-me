import { describe, expect, it } from "vitest";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { InfoResponse, NetworkInfo } from "@/shared/types/api.types";
import { collectRtt } from "@/signals/rtt/services/rtt-signal.service";

/** A context whose server answered with the fixture and `network` changes. */
const context = (network: Partial<NetworkInfo>) => ({
  serverInfo: async (): Promise<InfoResponse> => ({
    ...INFO_GERMAN_HOME_LINE,
    network: { ...INFO_GERMAN_HOME_LINE.network, ...network },
  }),
});

describe("collectRtt", () => {
  it.each([
    ["QUIC", { clientQuicRtt: 18, clientTcpRtt: 0 }, 18, "quic"],
    ["TCP", { clientQuicRtt: 0, clientTcpRtt: 24 }, 24, "tcp"],
    ["TCP when QUIC is unknown", { clientQuicRtt: null, clientTcpRtt: 31 }, 31, "tcp"],
  ])("reads the %s round trip", async (_, network, rtt, transport) => {
    await expect(collectRtt(context(network))).resolves.toEqual({
      status: "ok",
      value: { rtt, colo: "FRA", transport },
      summary: { key: "rtt", params: { rtt, colo: "FRA" } },
    });
  });

  it("shows a question mark for an unknown data centre", async () => {
    const reading = await collectRtt(context({ colo: null }));

    expect(reading.status === "ok" && reading.summary.params?.colo).toBe("?");
  });

  it.each([
    ["both zero", { clientQuicRtt: 0, clientTcpRtt: 0 }],
    ["both unknown", { clientQuicRtt: null, clientTcpRtt: null }],
  ])("is unsupported with %s", async (_, network) => {
    await expect(collectRtt(context(network))).resolves.toEqual({ status: "unsupported" });
  });

  it("fails when the server could not be asked", async () => {
    await expect(collectRtt({ serverInfo: async () => null })).resolves.toEqual({
      status: "failed",
    });
  });
});
