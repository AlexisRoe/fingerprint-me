import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useBehaviourReport } from "@/behaviour/hooks/use-behaviour-report.hook";
import { createBehaviourStore } from "@/behaviour/store/behaviour.store";
import { createTestProviders } from "@/test/render.utils";

/** A store with twelve varied keystrokes typed. */
function typedStore() {
  const store = createBehaviourStore();
  let time = 0;
  for (let index = 0; index < 12; index += 1) {
    const hold = 80 + ((index * 37) % 50);
    store.getState().addKeystroke({ down: time, up: time + hold });
    time += hold + 90 + ((index * 53) % 80);
  }
  return store;
}

describe("useBehaviourReport", () => {
  it("keeps the demo out of the report unless the visitor opts in", () => {
    const behaviourStore = typedStore();
    const { wrapper } = createTestProviders({ behaviourStore });
    const { result } = renderHook(() => useBehaviourReport(), { wrapper });

    expect(result.current).toBeNull();

    act(() => behaviourStore.getState().setIncludeInReport(true));

    expect(result.current).toMatchObject({
      typing: { keys: 12 },
      previousTyping: null,
      attemptsAlike: null,
      pointer: null,
      likelihood: { verdict: "human" },
    });
  });

  it("reports derived numbers only, no keystroke or pointer events", () => {
    const behaviourStore = typedStore();
    behaviourStore.getState().addSample({ x: 1, y: 2, t: 3 });
    behaviourStore.getState().setIncludeInReport(true);
    const { wrapper } = createTestProviders({ behaviourStore });

    const { result } = renderHook(() => useBehaviourReport(), { wrapper });

    const text = JSON.stringify(result.current);
    expect(text).not.toMatch(/"down"|"up"|"x"|"y"|"t"/);
  });
});
