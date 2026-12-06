import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CHECK_DEFINITIONS } from "@/checks/constants/check-registry.constants";
import { useChecks } from "@/checks/hooks/use-checks.hook";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { createTestProviders } from "@/test/render.utils";

describe("useChecks", () => {
  it("waits for the reading, then compares every check", async () => {
    const fingerprintStore = createFingerprintStore([
      {
        id: "version",
        category: "browser",
        source: "script",
        identifies: 1,
        stability: 1,
        entropyBits: 1,
        partOfId: true,
        collect: async () => ({
          status: "ok",
          value: { userAgent: "Mozilla/5.0 Firefox/146.0", webdriver: true },
          summary: { key: "version" },
        }),
      },
    ]);
    const { wrapper } = createTestProviders({ fingerprintStore });
    const { result } = renderHook(() => useChecks(), { wrapper });

    expect(result.current).toEqual({
      ready: false,
      checks: [],
      consistent: 0,
      pending: CHECK_DEFINITIONS.map((definition) => definition.id),
    });
    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(result.current.pending).toEqual([]);
    expect(result.current.checks).toHaveLength(11);
    expect(result.current.checks.find((check) => check.id === "automation")).toMatchObject({
      outcome: "mismatch",
    });
    expect(result.current.consistent).toBe(0);
  });

  it("compares the GPU timing once the visitor's opt-in test has finished", () => {
    const fingerprintStore = createFingerprintStore([]);
    fingerprintStore
      .getState()
      .finishReading({ results: [], fingerprintId: null, serverInfo: null });
    const { wrapper } = createTestProviders({ fingerprintStore });
    const { result } = renderHook(() => useChecks(), { wrapper });
    const gpuCheck = () => result.current.checks.find((check) => check.id === "gpuTiming");
    expect(gpuCheck()).toMatchObject({ outcome: "unknown", message: "gpuNotRun" });

    const controller = new AbortController();
    act(() => {
      fingerprintStore.getState().startGpuTiming(controller);
      fingerprintStore.getState().finishGpuTiming(controller, {
        status: "ok",
        runs: [[0.5]],
        signatures: ["000000000000"],
        similarity: 1,
        medianDispatchMs: 0.5,
        adapter: { vendor: "apple", architecture: "metal-3", software: false },
      });
    });

    expect(gpuCheck()).toMatchObject({ outcome: "consistent", message: "gpuHardwareBoth" });
  });
});
