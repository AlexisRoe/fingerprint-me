import { useCallback, useEffect, useMemo } from "react";
import { MAX_IDENTIFYING_BITS, SIGNAL_TIMEOUT_MS } from "@/app/config/fingerprint.config";
import { createCssProbeLoader } from "@/css-probe/clients/css-probe.client";
import { PLACEHOLDER_DRAWING_SEED } from "@/fingerprint/constants/fingerprint-drawing.constants";
import { drawFingerprint } from "@/fingerprint/services/fingerprint-drawing.service";
import {
  computeFingerprintId,
  formatFingerprintId,
} from "@/fingerprint/services/fingerprint-id.service";
import {
  browserOf,
  detectProtections,
  identifyingBits,
} from "@/fingerprint/services/fingerprint-summary.service";
import {
  useFingerprintStore,
  useFingerprintStoreApi,
} from "@/fingerprint/store/fingerprint-store.context";
import type { DrawingStroke, Protection, ReadStatus } from "@/fingerprint/types/fingerprint.types";
import { createServerInfoLoader } from "@/server-info/clients/info.client";
import { collectSignals } from "@/signals/services/collect-signals.service";
import type { SignalDefinition, SignalResult } from "@/signals/types/signal.types";
import type { BrowserDescription } from "@/signals/version/types/version.types";

/** What {@link useFingerprint} returns. */
export interface UseFingerprintReturn {
  /** Whether the browser is being read or has been. */
  status: ReadStatus;
  /** The browser ID grouped for reading (`"a3f9 1c07 e2b4"`); `null` while reading or if none. */
  displayId: string | null;
  /** The drawing of the ID; a neutral placeholder drawing until an ID exists. */
  strokes: DrawingStroke[];
  /** Identifying information in bits. */
  bits: number;
  /** Bits at which the power bar is full. */
  maxBits: number;
  /** Number of signals that could be read. */
  signalsRead: number;
  /** Number of signals the page tries to read. */
  total: number;
  /** The browser, or `null` when it could not be recognised. */
  browser: BrowserDescription | null;
  /** Protections found; empty when none. */
  protections: Protection[];
  /** The signals the page reads. */
  definitions: readonly SignalDefinition[];
  /** Results of the last reading, in definition order. */
  results: readonly SignalResult[];
  /** Reads every signal again; does nothing while a reading runs. */
  readAgain: () => Promise<void>;
}

/**
 * The page's reading of the visitor's browser: starts reading every signal when first used, and
 * gives the ID, its drawing, the identifying bits, the recognised browser and protections. The
 * reading stays in memory; nothing is sent or stored. Used by the hero card and the signal explorer;
 * any number of components may use it, the browser is read once.
 *
 * @example
 * const { displayId, bits, readAgain } = useFingerprint();
 */
export function useFingerprint(): UseFingerprintReturn {
  const store = useFingerprintStoreApi();
  const status = useFingerprintStore((state) => state.status);
  const definitions = useFingerprintStore((state) => state.definitions);
  const results = useFingerprintStore((state) => state.results);
  const fingerprintId = useFingerprintStore((state) => state.fingerprintId);

  const readAgain = useCallback(async () => {
    const state = store.getState();
    if (!state.startReading()) return;
    let readings: SignalResult[] = [];
    let id: string | null = null;
    try {
      readings = await collectSignals(state.definitions, SIGNAL_TIMEOUT_MS, {
        serverInfo: createServerInfoLoader(),
        cssProbe: createCssProbeLoader(),
      });
      id = await computeFingerprintId(state.definitions, readings);
    } catch {
      // Without Web Crypto (an insecure context) there is no ID; the readings still show.
      id = null;
    } finally {
      store.getState().finishReading(readings, id);
    }
  }, [store]);

  useEffect(() => {
    if (store.getState().status === "idle") void readAgain();
  }, [store, readAgain]);

  const strokes = useMemo(
    () => drawFingerprint(fingerprintId ?? PLACEHOLDER_DRAWING_SEED),
    [fingerprintId],
  );
  const summary = useMemo(
    () => ({
      bits: identifyingBits(definitions, results),
      signalsRead: results.filter((result) => result.reading.status === "ok").length,
      browser: browserOf(results),
      protections: detectProtections(results),
    }),
    [definitions, results],
  );

  return {
    status,
    displayId: status === "done" && fingerprintId ? formatFingerprintId(fingerprintId) : null,
    strokes,
    maxBits: MAX_IDENTIFYING_BITS,
    total: definitions.length,
    definitions,
    results,
    readAgain,
    ...summary,
  };
}
