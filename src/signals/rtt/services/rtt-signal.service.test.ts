import { describe, expect, it } from "vitest";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { InfoResponse, NetworkInfo } from "@/shared/types/api.types";
import { collectRtt, type ResourceTimingLike } from "@/signals/rtt/services/rtt-signal.service";

/** A context whose server answered with the fixture and `network` changes. */
const context = (network: Partial<NetworkInfo>) => ({
  serverInfo: async (): Promise<InfoResponse> => ({
    ...INFO_GERMAN_HOME_LINE,
    network: { ...INFO_GERMAN_HOME_LINE.network, ...network },
  }),
});

/** A page without resource timing entries. */
const noTiming = { performance: { getEntriesByType: () => [] } };

/** A page whose timing of `/api/info` took `waitMs` from request to first byte, `edgeMs` of them in the worker. */
function timing(
  waitMs: number,
  edgeMs: number | null,
  name = "https://fingerprint-me.mnrv.cc/api/info",
) {
  const entry: ResourceTimingLike = {
    name,
    requestStart: 1000,
    responseStart: 1000 + waitMs,
    serverTiming: edgeMs === null ? [] : [{ name: "edge", duration: edgeMs }],
  };
  return { performance: { getEntriesByType: () => [entry] } };
}

describe("collectRtt", () => {
  it("compares Cloudflare's round trip with the page's own wait, minus the worker's time", async () => {
    const reading = await collectRtt(
      context({ clientQuicRtt: 0, clientTcpRtt: 24 }),
      timing(90, 60),
    );

    expect(reading).toEqual({
      status: "ok",
      value: { rtt: 24, colo: "FRA", transport: "tcp", browserRtt: 30 },
      summary: { key: "rttCompared", params: { rtt: 24, colo: "FRA", browser: 30 } },
    });
  });

  it("uses the latest timing of /api/info and ignores other requests", async () => {
    const entries: ResourceTimingLike[] = [
      { name: "https://x.test/api/info", requestStart: 0, responseStart: 500, serverTiming: [] },
      { name: "https://x.test/assets/app.js", requestStart: 0, responseStart: 5, serverTiming: [] },
      { name: "https://x.test/api/info", requestStart: 100, responseStart: 140, serverTiming: [] },
      { name: "https://x.test/api/info?x=1", requestStart: 0, responseStart: 2, serverTiming: [] },
    ];

    const reading = await collectRtt(context({ clientTcpRtt: 24 }), {
      performance: { getEntriesByType: () => entries },
    });

    expect(reading.status === "ok" && reading.value).toMatchObject({ browserRtt: 40 });
  });

  it.each([
    ["no worker time", timing(30, null), 30],
    ["a worker time longer than the wait", timing(30, 50), 0],
    ["a fractional wait", timing(30.6, 0), 31],
  ])("handles %s", async (_, page, browserRtt) => {
    const reading = await collectRtt(context({ clientTcpRtt: 24 }), page);

    expect(reading.status === "ok" && reading.value).toMatchObject({ browserRtt });
  });

  it.each([
    ["no Resource Timing", {}],
    ["no /api/info entry", noTiming],
    [
      "timing hidden by the browser (zeros)",
      {
        performance: {
          getEntriesByType: () => [
            {
              name: "https://x.test/api/info",
              requestStart: 0,
              responseStart: 0,
              serverTiming: [],
            },
          ],
        },
      },
    ],
    [
      "a malformed entry",
      {
        performance: {
          getEntriesByType: () =>
            [
              { name: "https://x.test/api/info", requestStart: "a", responseStart: Number.NaN },
            ] as never,
        },
      },
    ],
    [
      "a reader that throws",
      {
        performance: {
          getEntriesByType: () => {
            throw new Error("no");
          },
        },
      },
    ],
  ])("leaves the page's timing out with %s", async (_, page) => {
    const reading = await collectRtt(context({ clientTcpRtt: 24 }), page);

    expect(reading).toMatchObject({
      status: "ok",
      value: { browserRtt: null },
      summary: { key: "rtt" },
    });
  });

  it.each([
    ["QUIC", { clientQuicRtt: 18, clientTcpRtt: 0 }, 18, "quic"],
    ["TCP", { clientQuicRtt: 0, clientTcpRtt: 24 }, 24, "tcp"],
    ["TCP when QUIC is unknown", { clientQuicRtt: null, clientTcpRtt: 31 }, 31, "tcp"],
  ])("reads the %s round trip", async (_, network, rtt, transport) => {
    await expect(collectRtt(context(network), noTiming)).resolves.toEqual({
      status: "ok",
      value: { rtt, colo: "FRA", transport, browserRtt: null },
      summary: { key: "rtt", params: { rtt, colo: "FRA" } },
    });
  });

  it("shows a question mark for an unknown data centre", async () => {
    const reading = await collectRtt(context({ colo: null }), noTiming);

    expect(reading.status === "ok" && reading.summary.params?.colo).toBe("?");
  });

  it.each([
    ["both zero", { clientQuicRtt: 0, clientTcpRtt: 0 }],
    ["both unknown", { clientQuicRtt: null, clientTcpRtt: null }],
  ])("is unsupported with %s", async (_, network) => {
    await expect(collectRtt(context(network), noTiming)).resolves.toEqual({
      status: "unsupported",
    });
  });

  it("fails when the server could not be asked", async () => {
    await expect(collectRtt({ serverInfo: async () => null })).resolves.toEqual({
      status: "failed",
    });
  });
});
