import { describe, expect, it } from "vitest";
import { collectCpu } from "@/signals/cpu/services/cpu-signal.service";

describe("collectCpu", () => {
  it("reads cores and the memory class in Chromium", async () => {
    await expect(
      collectCpu({ navigator: { hardwareConcurrency: 12, deviceMemory: 8 } }),
    ).resolves.toEqual({
      status: "ok",
      value: { cores: 12, memory: 8 },
      summary: { key: "cpuCoresMemory", params: { count: 12, memory: 8 } },
    });
  });

  it("reads cores alone where memory is not reported (Firefox, Safari)", async () => {
    await expect(collectCpu({ navigator: { hardwareConcurrency: 8 } })).resolves.toEqual({
      status: "ok",
      value: { cores: 8, memory: null },
      summary: { key: "cpuCores", params: { count: 8 } },
    });
  });

  it("shows only the memory class when the core count is unknown", async () => {
    const reading = await collectCpu({ navigator: { deviceMemory: 4 } });

    expect(reading.status === "ok" && reading.summary).toEqual({
      key: "cpuMemoryOnly",
      params: { memory: 4 },
    });
  });

  it.each([
    ["no navigator", {}],
    ["neither value", { navigator: {} }],
    ["nonsense values", { navigator: { hardwareConcurrency: -1, deviceMemory: Number.NaN } }],
  ])("is unsupported with %s", async (_, source) => {
    await expect(collectCpu(source)).resolves.toEqual({ status: "unsupported" });
  });
});
