import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMediaQuery } from "@/shared/hooks/use-media-query.hook";
import { installMatchMedia } from "@/test/match-media.utils";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useMediaQuery", () => {
  it("reports whether the query matches", () => {
    installMatchMedia(true);

    const { result } = renderHook(() => useMediaQuery("(max-width: 600px)"));

    expect(result.current).toBe(true);
  });

  it("updates when the query starts or stops matching", () => {
    const media = installMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery("(max-width: 600px)"));

    act(() => media.setMatches(true));
    expect(result.current).toBe(true);

    act(() => media.setMatches(false));
    expect(result.current).toBe(false);
  });

  it("reports no match where matchMedia is unavailable", () => {
    vi.stubGlobal("matchMedia", undefined);

    const { result } = renderHook(() => useMediaQuery("(max-width: 600px)"));

    expect(result.current).toBe(false);
  });
});
