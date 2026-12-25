import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import { BLOCKED_DEFINITIONS, LIVE_DEFINITIONS } from "@/technical/fixtures/live-reading.fixtures";
import { useLiveReading } from "@/technical/hooks/use-live-reading.hook";
import { createTestProviders } from "@/test/render.utils";

/** Renders the hook over the given signals. */
function renderLiveReading(definitions = LIVE_DEFINITIONS) {
  const fingerprintStore = createFingerprintStore(definitions);
  const { wrapper } = createTestProviders({ fingerprintStore });
  return { ...renderHook(() => useLiveReading(), { wrapper }), fingerprintStore };
}

describe("useLiveReading", () => {
  it("is empty until the browser has been read, then names the strongest signals", async () => {
    const { result } = renderLiveReading();
    expect(result.current).toMatchObject({ ready: false, signals: [], displayId: null });

    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(result.current.signals.map(({ name }) => name)).toEqual([
      "Installed fonts",
      "Canvas drawing",
      "Processor and memory",
      "Screen",
    ]);
    expect(result.current).toMatchObject({ more: 1, bits: 21, server: null });
    expect(result.current.displayId).toMatch(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/);
  });

  it("keeps the last reading while the browser is read again", async () => {
    const { result, fingerprintStore } = renderLiveReading();
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() => {
      fingerprintStore.getState().startReading();
    });

    expect(result.current.ready).toBe(true);
    expect(result.current.signals).toHaveLength(4);
  });

  it("is ready without signals or ID when the browser refuses everything", async () => {
    const { result } = renderLiveReading(BLOCKED_DEFINITIONS);

    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current).toMatchObject({ signals: [], more: 0, displayId: null, bits: 0 });
  });

  it("shows what the server saw", async () => {
    const { result, fingerprintStore } = renderLiveReading();
    await waitFor(() => expect(result.current.ready).toBe(true));

    act(() =>
      fingerprintStore.getState().finishReading({
        results: [],
        fingerprintId: null,
        serverInfo: INFO_GERMAN_HOME_LINE,
      }),
    );

    expect(result.current.server?.provider).toBe("Deutsche Telekom AG");
  });
});
