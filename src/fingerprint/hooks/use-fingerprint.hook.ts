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
  identifyingBits,
  whereaboutsOf,
} from "@/fingerprint/services/fingerprint-summary.service";
import {
  useFingerprintStore,
  useFingerprintStoreApi,
} from "@/fingerprint/store/fingerprint-store.context";
import type {
  DrawingStroke,
  ReadAgainOutcome,
  ReadStatus,
  Whereabouts,
} from "@/fingerprint/types/fingerprint.types";
import { createServerInfoLoader } from "@/server-info/clients/info.client";
import type { InfoResponse } from "@/shared/types/api.types";
import { clearResourceTimings } from "@/shared/utils/resource-timing.utils";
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
  /** Bits at the end of the "identifying power" scale. */
  maxBits: number;
  /** Number of signals that could be read. */
  signalsRead: number;
  /** Number of signals the page tries to read. */
  total: number;
  /** The browser, or `null` when it could not be recognised. */
  browser: BrowserDescription | null;
  /** The IP location, or the time zone when no location is known; `null` when neither was read. */
  whereabouts: Whereabouts | null;
  /** The signals the page reads. */
  definitions: readonly SignalDefinition[];
  /** Results of the last reading, in definition order. */
  results: readonly SignalResult[];
  /** What the edge worker saw during the last reading; `null` before or when unreachable. */
  serverInfo: InfoResponse | null;
  /**
   * Reads every signal again and tells whether the ID stayed the same; resolves `busy` without
   * reading while a reading runs. Stops a running GPU timing test.
   */
  readAgain: () => Promise<ReadAgainOutcome>;
}

/**
 * The page's reading of the visitor's browser: starts reading every signal when first used, and
 * gives the ID, its drawing, the identifying bits, the recognised browser and where the visitor seems to be. The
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
  const serverInfo = useFingerprintStore((state) => state.serverInfo);

  const readAgain = useCallback(async (): Promise<ReadAgainOutcome> => {
    const state = store.getState();
    const previous = state.status === "done" ? state.fingerprintId : undefined;
    if (!state.startReading()) return "busy";
    // A GPU test would disturb the graphics signals and belongs to the old reading.
    state.cancelGpuTiming();
    // The CSS probe and the RTT signal read Resource Timing; a full list would hide this reading's
    // requests from them (#38).
    clearResourceTimings();
    const loadServerInfo = createServerInfoLoader();
    let serverAsked = false;
    const context = {
      serverInfo: () => {
        serverAsked = true;
        return loadServerInfo();
      },
      cssProbe: createCssProbeLoader(),
    };
    let readings: SignalResult[] = [];
    let id: string | null = null;
    let info: InfoResponse | null = null;
    try {
      readings = await collectSignals(state.definitions, SIGNAL_TIMEOUT_MS, context);
      // Keep the server's answer for the checks, but never ask it only for that.
      info = serverAsked ? await loadServerInfo() : null;
      id = await computeFingerprintId(state.definitions, readings);
    } catch {
      // Without Web Crypto (an insecure context) there is no ID; the readings still show.
      id = null;
    } finally {
      store.getState().finishReading({ results: readings, fingerprintId: id, serverInfo: info });
    }
    if (id === null) return "noId";
    if (previous === undefined) return "first";
    return previous === id ? "same" : "changed";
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
      whereabouts: whereaboutsOf(results),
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
    serverInfo,
    readAgain,
    ...summary,
  };
}
