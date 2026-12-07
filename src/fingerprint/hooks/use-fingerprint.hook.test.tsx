import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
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
  webdriver: false,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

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
      whereabouts: null,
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

  it("stops a running GPU timing test when the browser is read again", async () => {
    const { result, fingerprintStore } = renderFingerprint([]);
    await waitFor(() => expect(result.current.status).toBe("done"));
    const controller = new AbortController();
    fingerprintStore.getState().startGpuTiming(controller);

    await act(() => result.current.readAgain());

    expect(controller.signal.aborted).toBe(true);
  });

  it("clears the resource timing list before every reading collects its signals (#38)", async () => {
    const events: string[] = [];
    vi.stubGlobal("performance", {
      now: () => Date.now(),
      getEntriesByType: () => [],
      clearResourceTimings: () => events.push("clear"),
    });
    const { result } = renderFingerprint([
      definition("cpu", async () => {
        events.push("collect");
        return { status: "ok", value: 8, summary: { key: "cpuCores" } };
      }),
    ]);
    await waitFor(() => expect(result.current.status).toBe("done"));

    await act(() => result.current.readAgain());
    await act(() => result.current.readAgain());

    expect(events).toEqual(["clear", "collect", "clear", "collect", "clear", "collect"]);
  });

  it("reports whether reading again kept the ID", async () => {
    let cores = 8;
    const { result } = renderFingerprint([
      definition("cpu", async () => ({ status: "ok", value: cores, summary: { key: "cpuCores" } })),
    ]);
    await waitFor(() => expect(result.current.status).toBe("done"));

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.readAgain();
    });
    expect(outcome).toBe("same");

    cores = 4;
    await act(async () => {
      outcome = await result.current.readAgain();
    });
    expect(outcome).toBe("changed");
  });

  it("does not start a second reading while one runs", async () => {
    let release: () => void = () => {};
    const { result } = renderFingerprint([
      definition(
        "cpu",
        () =>
          new Promise((resolve) => {
            release = () => resolve({ status: "blocked" });
          }),
      ),
    ]);
    await waitFor(() => expect(result.current.status).toBe("reading"));

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.readAgain();
    });
    release();

    expect(outcome).toBe("busy");
    await waitFor(() => expect(result.current.status).toBe("done"));
  });

  it("reports that no ID could be computed when nothing was read", async () => {
    const { result } = renderFingerprint([definition("cpu", async () => ({ status: "blocked" }))]);
    await waitFor(() => expect(result.current.status).toBe("done"));

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.readAgain();
    });

    expect(outcome).toBe("noId");
  });

  it("keeps the server's answer of the reading, asked once, for the checks", async () => {
    const fetchSpy = vi.fn(async () => Response.json(INFO_GERMAN_HOME_LINE));
    vi.stubGlobal("fetch", fetchSpy);
    const { result } = renderFingerprint([
      {
        ...definition("ip", async () => ({ status: "blocked" })),
        collect: async (context) => {
          await context.serverInfo();
          return { status: "blocked" };
        },
      },
    ]);

    await waitFor(() => expect(result.current.status).toBe("done"));

    expect(result.current.serverInfo?.network.asn).toBe(3320);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("never asks the server only for the checks when no signal needs it", async () => {
    const fetchSpy = vi.fn(async () => Response.json(INFO_GERMAN_HOME_LINE));
    vi.stubGlobal("fetch", fetchSpy);
    const { result } = renderFingerprint([definition("cpu", async () => ({ status: "blocked" }))]);

    await waitFor(() => expect(result.current.status).toBe("done"));

    expect(result.current.serverInfo).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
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
