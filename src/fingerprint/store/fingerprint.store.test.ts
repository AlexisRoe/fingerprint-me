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
});
