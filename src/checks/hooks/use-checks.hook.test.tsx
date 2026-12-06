import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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

    expect(result.current).toEqual({ ready: false, checks: [], consistent: 0 });
    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(result.current.checks).toHaveLength(9);
    expect(result.current.checks.find((check) => check.id === "automation")).toMatchObject({
      outcome: "mismatch",
    });
    expect(result.current.consistent).toBe(0);
  });
});
