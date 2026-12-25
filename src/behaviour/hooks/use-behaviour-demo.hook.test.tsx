import { act, renderHook } from "@testing-library/react";
import type { KeyboardEvent, PointerEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useBehaviourDemo } from "@/behaviour/hooks/use-behaviour-demo.hook";
import { createBehaviourStore } from "@/behaviour/store/behaviour.store";
import { createTestProviders } from "@/test/render.utils";

/** Runs `handle` as if its event arrived at `time` ms on the page clock. */
function at(time: number, handle: () => void) {
  vi.spyOn(performance, "now").mockReturnValue(time);
  act(handle);
}

/** A keyboard event as React hands it to the handlers. */
function key(code: string, extra: { repeat?: boolean; composing?: boolean } = {}) {
  return {
    code,
    repeat: extra.repeat ?? false,
    nativeEvent: { isComposing: extra.composing ?? false },
  } as unknown as KeyboardEvent<HTMLElement>;
}

/** A pointer move at page position (x, y) over an area whose top left corner is at (100, 50). */
function move(x: number, y: number) {
  return {
    clientX: x,
    clientY: y,
    currentTarget: { getBoundingClientRect: () => ({ left: 100, top: 50 }) },
  } as unknown as PointerEvent<HTMLElement>;
}

function renderDemo() {
  const behaviourStore = createBehaviourStore();
  const { wrapper } = createTestProviders({ behaviourStore });
  return { ...renderHook(() => useBehaviourDemo(), { wrapper }), behaviourStore };
}

type Demo = ReturnType<typeof useBehaviourDemo>;

/** Types `count` keys with a varied, human rhythm starting at `start` ms. */
function typeKeys(result: { current: Demo }, count: number, start = 0) {
  let time = start;
  for (let index = 0; index < count; index += 1) {
    const hold = 80 + ((index * 37) % 50);
    const code = `Key${String.fromCharCode(65 + (index % 26))}`;
    at(time, () => result.current.fieldHandlers.onKeyDown(key(code)));
    at(time + hold, () => result.current.fieldHandlers.onKeyUp(key(code)));
    time += hold + 90 + ((index * 53) % 80);
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useBehaviourDemo", () => {
  it("keeps when keys went down and up, never which keys", () => {
    const { result, behaviourStore } = renderDemo();

    at(100, () => result.current.fieldHandlers.onKeyDown(key("KeyS")));
    at(190, () => result.current.fieldHandlers.onKeyUp(key("KeyS")));

    expect(behaviourStore.getState().strokes).toEqual([{ down: 100, up: 190 }]);
    expect(JSON.stringify(behaviourStore.getState())).not.toContain("KeyS");
    expect(result.current.keys).toBe(1);
  });

  it("shows the rhythm once enough keys were typed", () => {
    const { result } = renderDemo();

    typeKeys(result, 9);
    expect(result.current.rhythm).toBeNull();
    typeKeys(result, 1, 10_000);

    expect(result.current.rhythm).toMatchObject({ keys: 10 });
    expect(result.current.likelihood.verdict).toBe("human");
  });

  it.each([
    ["auto-repeat of a held key", { repeat: true }],
    ["input-method composition", { composing: true }],
  ])("ignores %s", (_case, extra) => {
    const { result } = renderDemo();

    at(0, () => result.current.fieldHandlers.onKeyDown(key("KeyA", extra)));
    at(90, () => result.current.fieldHandlers.onKeyUp(key("KeyA")));

    expect(result.current.keys).toBe(0);
  });

  it("ignores a release without a press, and keys still held when the field loses focus", () => {
    const { result } = renderDemo();

    at(90, () => result.current.fieldHandlers.onKeyUp(key("KeyA")));
    at(100, () => result.current.fieldHandlers.onKeyDown(key("KeyB")));
    act(() => result.current.fieldHandlers.onBlur());
    at(190, () => result.current.fieldHandlers.onKeyUp(key("KeyB")));

    expect(result.current.keys).toBe(0);
  });

  it("follows the pointer relative to the area", () => {
    const { result, behaviourStore } = renderDemo();

    at(16, () => result.current.areaHandlers.onPointerMove(move(130, 70)));

    expect(behaviourStore.getState().samples).toEqual([{ x: 30, y: 20, t: 16 }]);
    expect(result.current.samples).toBe(1);
  });

  it("compares a second attempt with the first, and starts it with an empty field", () => {
    const { result } = renderDemo();
    typeKeys(result, 12);

    act(() => result.current.nextAttempt());
    expect(result.current).toMatchObject({ attempt: 1, keys: 0, alikePercent: null });
    typeKeys(result, 12, 50_000);

    expect(result.current.previous).not.toBeNull();
    expect(result.current.alikePercent).toBe(100);
  });

  it("forgets everything on clear", () => {
    const { result } = renderDemo();
    typeKeys(result, 12);
    act(() => result.current.nextAttempt());
    at(16, () => result.current.areaHandlers.onPointerMove(move(130, 70)));

    act(() => result.current.clear());

    expect(result.current).toMatchObject({ keys: 0, samples: 0, previous: null, rhythm: null });
  });

  it("adds no listener to the page and sends nothing", () => {
    const onWindow = vi.spyOn(window, "addEventListener");
    const onDocument = vi.spyOn(document, "addEventListener");
    // The providers around it (the toasts) add listeners of their own; the demo must add none to them.
    renderHook(() => null, { wrapper: createTestProviders().wrapper }).unmount();
    const providersOnWindow = onWindow.mock.calls.map(([type]) => type);
    const providersOnDocument = onDocument.mock.calls.map(([type]) => type);
    onWindow.mockClear();
    onDocument.mockClear();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const { result } = renderDemo();

    typeKeys(result, 12);
    at(16, () => result.current.areaHandlers.onPointerMove(move(130, 70)));

    expect(onWindow.mock.calls.map(([type]) => type)).toEqual(providersOnWindow);
    expect(onDocument.mock.calls.map(([type]) => type)).toEqual(providersOnDocument);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("leaves the report option off until the visitor ticks it", () => {
    const { result } = renderDemo();
    expect(result.current.includeInReport).toBe(false);

    act(() => result.current.setIncludeInReport(true));

    expect(result.current.includeInReport).toBe(true);
  });
});
