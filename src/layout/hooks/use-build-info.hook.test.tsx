import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useBuildInfo } from "@/layout/hooks/use-build-info.hook";

describe("useBuildInfo", () => {
  it("returns the version, short commit and formatted date of the running build", () => {
    // The test build's values are fixed in vitest.config.ts.
    const { result } = renderHook(() => useBuildInfo());

    expect(result.current).toEqual({
      version: "0.0.0-test",
      commit: "0000000",
      commitUrl: "https://github.com/AlexisRoe/minerva-fingerprint-me/commit/0000000",
      builtAt: "2026-01-01 00:00 UTC",
    });
  });
});
