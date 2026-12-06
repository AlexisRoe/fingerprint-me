import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOAST_DURATION_MS } from "@/app/config/ui.config";
import { useToast } from "@/shared/hooks/use-toast.hook";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useToast", () => {
  it("shows a message and hides it after the toast duration", () => {
    const { result } = renderHook(() => useToast());

    act(() => result.current.show("Report copied"));
    expect(result.current.message).toBe("Report copied");

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(result.current.message).toBe("Report copied");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.message).toBeNull();
  });

  it("replaces a message and restarts the timer", () => {
    const { result } = renderHook(() => useToast());

    act(() => result.current.show("first"));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 100));
    act(() => result.current.show("second"));
    act(() => vi.advanceTimersByTime(200));

    expect(result.current.message).toBe("second");
  });

  it("clears its timer when unmounted", () => {
    const { result, unmount } = renderHook(() => useToast());
    act(() => result.current.show("bye"));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
