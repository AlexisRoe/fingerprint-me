import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INITIAL_LOADING_MIN_MS, LOADING_OVERLAY_FADE_MS } from "@/app/config/ui.config";
import { useInitialLoading } from "@/fingerprint/hooks/use-initial-loading.hook";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { installMatchMedia } from "@/test/match-media.utils";
import { createTestProviders } from "@/test/render.utils";

/** A finished reading with an ID, as the store receives it. */
const FINISHED = { results: [], fingerprintId: "a3f91c07e2b4", serverInfo: null };

/**
 * Renders the hook over a store whose first reading has already started, so the test decides
 * when it finishes instead of real signals.
 */
function renderInitialLoading() {
  const fingerprintStore = createFingerprintStore([]);
  fingerprintStore.getState().startReading();
  const { wrapper } = createTestProviders({ fingerprintStore });
  const finish = () => act(() => fingerprintStore.getState().finishReading(FINISHED));
  return { ...renderHook(() => useInitialLoading(), { wrapper }), fingerprintStore, finish };
}

/** Moves the fake clock forward inside `act`, so React applies the state updates. */
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  installMatchMedia(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useInitialLoading", () => {
  it("covers the page while the first reading runs, with a drawing to show", () => {
    const { result } = renderInitialLoading();

    expect(result.current.phase).toBe("covering");
    expect(result.current.covering).toBe(true);
    expect(result.current.strokes.length).toBeGreaterThan(0);
  });

  it("keeps covering until the minimum time has passed, even when the reading is done", () => {
    const { result, finish } = renderInitialLoading();
    finish();

    advance(INITIAL_LOADING_MIN_MS - 1);

    expect(result.current.phase).toBe("covering");
  });

  it("starts leaving once the reading is done and the minimum time has passed", () => {
    const { result, finish } = renderInitialLoading();
    finish();

    advance(INITIAL_LOADING_MIN_MS);

    expect(result.current.phase).toBe("leaving");
    expect(result.current.covering).toBe(false);
  });

  it("keeps covering past the minimum while the reading runs, and leaves once it finishes", () => {
    const { result, finish } = renderInitialLoading();

    advance(INITIAL_LOADING_MIN_MS * 3);
    expect(result.current.phase).toBe("covering");

    finish();
    expect(result.current.phase).toBe("leaving");
  });

  it("is gone once the fade has played", () => {
    const { result, finish } = renderInitialLoading();
    finish();
    advance(INITIAL_LOADING_MIN_MS);

    advance(LOADING_OVERLAY_FADE_MS - 1);
    expect(result.current.phase).toBe("leaving");
    advance(1);
    expect(result.current.phase).toBe("gone");
  });

  it("is gone without a fade when the visitor prefers reduced motion", () => {
    installMatchMedia(true);
    const { result, finish } = renderInitialLoading();
    finish();

    advance(INITIAL_LOADING_MIN_MS);

    expect(result.current.phase).toBe("gone");
  });

  it("never covers again when the browser is read again", () => {
    const { result, finish, fingerprintStore } = renderInitialLoading();
    finish();
    advance(INITIAL_LOADING_MIN_MS + LOADING_OVERLAY_FADE_MS);

    act(() => {
      fingerprintStore.getState().startReading();
    });
    advance(INITIAL_LOADING_MIN_MS);

    expect(result.current.phase).toBe("gone");
    expect(result.current.covering).toBe(false);
  });

  it("leaves no timer running after unmounting", () => {
    const { unmount } = renderInitialLoading();

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
