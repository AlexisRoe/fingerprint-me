import { describe, expect, it } from "vitest";
import { collectNetwork } from "@/signals/network/services/network-signal.service";

describe("collectNetwork", () => {
  it("reads the connection estimate", async () => {
    await expect(
      collectNetwork({
        navigator: { connection: { effectiveType: "4g", rtt: 50, downlink: 10, saveData: false } },
      }),
    ).resolves.toEqual({
      status: "ok",
      value: { effectiveType: "4g", rtt: 50, downlink: 10, saveData: false },
      summary: { key: "network", params: { type: "4g", rtt: 50, downlink: 10 } },
    });
  });

  it("shows question marks for missing estimates", async () => {
    const reading = await collectNetwork({ navigator: { connection: {} } });

    expect(reading.status === "ok" && reading.summary.params).toEqual({
      type: "?",
      rtt: "?",
      downlink: "?",
    });
  });

  it("is unsupported in Firefox and Safari", async () => {
    await expect(collectNetwork({ navigator: {} })).resolves.toEqual({ status: "unsupported" });
  });
});
