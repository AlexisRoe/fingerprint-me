import { describe, expect, it } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";

describe("createFingerprintStore", () => {
  it("starts idle and empty", () => {
    const state = createFingerprintStore([]).getState();

    expect(state).toMatchObject({ status: "idle", results: [], fingerprintId: null });
  });

  it("lets only one reading run at a time", () => {
    const store = createFingerprintStore([]);

    expect(store.getState().startReading()).toBe(true);
    expect(store.getState().startReading()).toBe(false);
    expect(store.getState().status).toBe("reading");
  });

  it("stores a finished reading and allows the next one", () => {
    const store = createFingerprintStore([]);
    store.getState().startReading();
    const results = [{ id: "cpu" as const, reading: { status: "blocked" as const }, hash: null }];

    store
      .getState()
      .finishReading({ results, fingerprintId: "a3f91c07e2b4", serverInfo: INFO_GERMAN_HOME_LINE });

    expect(store.getState()).toMatchObject({
      status: "done",
      results,
      fingerprintId: "a3f91c07e2b4",
      serverInfo: INFO_GERMAN_HOME_LINE,
    });
    expect(store.getState().startReading()).toBe(true);
  });

  it("never writes to storage", () => {
    const store = createFingerprintStore([]);
    store.getState().startReading();
    store
      .getState()
      .finishReading({ results: [], fingerprintId: "a3f91c07e2b4", serverInfo: null });

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  describe("GPU timing test", () => {
    it("lets only one GPU test run at a time and keeps its result", () => {
      const store = createFingerprintStore([]);
      const controller = new AbortController();

      expect(store.getState().gpuTiming).toEqual({ phase: "idle" });
      expect(store.getState().startGpuTiming(controller)).toBe(true);
      expect(store.getState().startGpuTiming(new AbortController())).toBe(false);

      store.getState().finishGpuTiming(controller, { status: "unsupported" });

      expect(store.getState().gpuTiming).toEqual({
        phase: "done",
        result: { status: "unsupported" },
      });
    });

    it("cancels a running test through its controller", () => {
      const store = createFingerprintStore([]);
      const controller = new AbortController();
      store.getState().startGpuTiming(controller);

      store.getState().cancelGpuTiming();

      expect(controller.signal.aborted).toBe(true);
    });

    it("ignores the result of a run that is no longer the current one", () => {
      const store = createFingerprintStore([]);
      const stale = new AbortController();
      store.getState().startGpuTiming(stale);
      store.getState().finishGpuTiming(stale, { status: "cancelled" });
      const current = new AbortController();
      store.getState().startGpuTiming(current);

      store.getState().finishGpuTiming(stale, { status: "failed" });

      expect(store.getState().gpuTiming.phase).toBe("running");
    });

    it("does nothing when cancelling while no test runs", () => {
      const store = createFingerprintStore([]);

      store.getState().cancelGpuTiming();

      expect(store.getState().gpuTiming).toEqual({ phase: "idle" });
    });
  });
});
