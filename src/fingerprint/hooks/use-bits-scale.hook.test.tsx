import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MAX_IDENTIFYING_BITS } from "@/app/config/fingerprint.config";
import { useBitsScale } from "@/fingerprint/hooks/use-bits-scale.hook";
import { createFingerprintStore } from "@/fingerprint/store/fingerprint.store";
import type { SignalDefinition } from "@/signals/types/signal.types";
import { createTestProviders } from "@/test/render.utils";

/** A signal worth 25 bits. */
const SIGNAL: SignalDefinition = {
  id: "cpu",
  category: "device",
  source: "script",
  identifies: 1,
  stability: 1,
  entropyBits: 25,
  partOfId: true,
  collect: async () => ({ status: "ok", value: 8, summary: { key: "cpuCores" } }),
};

describe("useBitsScale", () => {
  it("stands at 0 while reading, then shows how far the visitor's bits reach", async () => {
    const { wrapper } = createTestProviders({ fingerprintStore: createFingerprintStore([SIGNAL]) });
    const { result } = renderHook(() => useBitsScale(), { wrapper });

    expect(result.current).toMatchObject({ reading: true, scale: { bits: 0, position: 0 } });

    await waitFor(() => expect(result.current.reading).toBe(false));
    expect(result.current.scale).toMatchObject({ bits: 25, max: MAX_IDENTIFYING_BITS });
    expect(result.current.scale.landmarks.map(({ reached }) => reached)).toEqual([
      true,
      true,
      false,
    ]);
  });
});
