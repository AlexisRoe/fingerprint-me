import { describe, expect, it } from "vitest";
import { createBehaviourStore } from "@/behaviour/store/behaviour.store";

/** Ten keystrokes of 100 ms hold and 120 ms gap. */
const TEN_KEYS = Array.from({ length: 10 }, (_, index) => ({
  down: index * 220,
  up: index * 220 + 100,
}));

describe("createBehaviourStore", () => {
  it("starts empty, with the report option off", () => {
    expect(createBehaviourStore().getState()).toMatchObject({
      strokes: [],
      previous: null,
      samples: [],
      includeInReport: false,
    });
  });

  it("keeps only the newest events, so memory stays bounded", () => {
    const store = createBehaviourStore();
    for (let index = 0; index < 700; index += 1) {
      store.getState().addSample({ x: index, y: 0, t: index });
      store.getState().addKeystroke({ down: index, up: index + 1 });
    }

    expect(store.getState().samples).toHaveLength(600);
    expect(store.getState().samples[0]?.x).toBe(100);
    expect(store.getState().strokes).toHaveLength(600);
  });

  it("keeps a measured attempt to compare with and starts a fresh one", () => {
    const store = createBehaviourStore();
    for (const stroke of TEN_KEYS) store.getState().addKeystroke(stroke);

    store.getState().nextAttempt();

    expect(store.getState().strokes).toEqual([]);
    expect(store.getState().previous).toMatchObject({ keys: 10, dwell: { median: 100 } });
  });

  it("keeps the earlier attempt when the new one was too short to measure", () => {
    const store = createBehaviourStore();
    for (const stroke of TEN_KEYS) store.getState().addKeystroke(stroke);
    store.getState().nextAttempt();
    store.getState().addKeystroke({ down: 0, up: 90 });

    store.getState().nextAttempt();

    expect(store.getState().previous?.keys).toBe(10);
  });

  it("forgets everything on clear, but keeps the report choice", () => {
    const store = createBehaviourStore();
    for (const stroke of TEN_KEYS) store.getState().addKeystroke(stroke);
    store.getState().nextAttempt();
    store.getState().addSample({ x: 1, y: 1, t: 1 });
    store.getState().setIncludeInReport(true);

    store.getState().clear();

    expect(store.getState()).toMatchObject({
      strokes: [],
      previous: null,
      samples: [],
      includeInReport: true,
    });
  });

  it("never writes to storage", () => {
    const store = createBehaviourStore();
    store.getState().addKeystroke({ down: 0, up: 90 });
    store.getState().setIncludeInReport(true);

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
