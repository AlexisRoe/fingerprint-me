import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import type { SignalDefinition, SignalReading } from "@/signals/types/signal.types";
import { createTestProviders } from "@/test/render.utils";

/** A definition whose collector is `collect`. */
const definition = (
  id: SignalDefinition["id"],
  collect: () => Promise<SignalReading>,
  entropyBits = 4,
): SignalDefinition => ({
  id,
  category: "device",
  source: "script",
  identifies: 1,
  stability: 1,
  entropyBits,
  partOfId: true,
  collect,
});

const FIREFOX = {
  userAgent: "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0",
  platform: null,
  vendor: null,
  brands: null,
  mobile: null,
  uaPlatform: null,
  highEntropy: null,
};

/** Renders the hook over a store with the given signals. */
function renderFingerprint(definitions: SignalDefinition[]) {
  const fingerprintStore = createFingerprintStore(definitions);
  const { wrapper } = createTestProviders({ fingerprintStore });
  return { ...renderHook(() => useFingerprint(), { wrapper }), fingerprintStore };
}

describe("useFingerprint", () => {
  it("reads the browser on first use and shows the ID, bits and browser", async () => {
    const { result } = renderFingerprint([
      definition(
        "cpu",
        async () => ({ status: "ok", value: 8, summary: { key: "cpuCores" } }),
        2.4,
      ),
      definition("version", async () => ({
        status: "ok",
        value: FIREFOX,
        summary: { key: "version" },
      })),
      definition("battery", async () => ({ status: "unsupported" })),
    ]);

    expect(result.current.status).toBe("reading");
    expect(result.current.displayId).toBeNull();
    await waitFor(() => expect(result.current.status).toBe("done"));

    expect(result.current.displayId).toMatch(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/);
    expect(result.current).toMatchObject({
      bits: 6,
      signalsRead: 2,
      total: 3,
      browser: { browser: "Firefox", os: "Linux" },
      protections: [],
    });
  });

  it("reads once even when several components use it", async () => {
    const collect = vi.fn(async (): Promise<SignalReading> => ({ status: "blocked" }));
    const fingerprintStore = createFingerprintStore([definition("cpu", collect)]);
    const { wrapper } = createTestProviders({ fingerprintStore });

    renderHook(() => [useFingerprint(), useFingerprint()], { wrapper });
    await waitFor(() => expect(fingerprintStore.getState().status).toBe("done"));

    expect(collect).toHaveBeenCalledTimes(1);
  });

  it("gives the same ID when the browser is read again unchanged", async () => {
    const { result } = renderFingerprint([
      definition("cpu", async () => ({ status: "ok", value: 8, summary: { key: "cpuCores" } })),
    ]);
    await waitFor(() => expect(result.current.status).toBe("done"));
    const first = result.current.displayId;

    await act(() => result.current.readAgain());

    expect(result.current.displayId).toBe(first);
  });

  it("has no ID when nothing could be read, and still finishes", async () => {
    const { result } = renderFingerprint([definition("cpu", async () => ({ status: "blocked" }))]);

    await waitFor(() => expect(result.current.status).toBe("done"));

    expect(result.current.displayId).toBeNull();
    expect(result.current.signalsRead).toBe(0);
    expect(result.current.strokes.length).toBeGreaterThan(0);
  });

  it("finishes without an ID when Web Crypto is unavailable", async () => {
    const digest = vi.spyOn(crypto.subtle, "digest").mockRejectedValue(new Error("insecure"));
    const { result } = renderFingerprint([
      definition("cpu", async () => ({ status: "ok", value: 8, summary: { key: "cpuCores" } })),
    ]);

    await waitFor(() => expect(result.current.status).toBe("done"));
    digest.mockRestore();

    expect(result.current.displayId).toBeNull();
    expect(result.current.signalsRead).toBe(1);
  });

  it("draws a different print once the ID is known", async () => {
    const { result } = renderFingerprint([
      definition("cpu", async () => ({ status: "ok", value: 8, summary: { key: "cpuCores" } })),
    ]);
    const placeholder = result.current.strokes;

    await waitFor(() => expect(result.current.status).toBe("done"));

    expect(result.current.strokes).not.toEqual(placeholder);
  });
});
