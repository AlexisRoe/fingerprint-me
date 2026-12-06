import { createStore } from "zustand";
import type {
  FinishedReading,
  GpuTimingState,
  ReadStatus,
} from "@/fingerprint/types/fingerprint.types";
import type { InfoResponse } from "@/shared/types/api.types";
import type { SignalDefinition, SignalResult } from "@/signals/types/signal.types";
import type { GpuTimingResult } from "@/signals/webgpu-timing/types/gpu-timing.types";

/** The page's reading of the browser and the actions that update it. Kept in memory only. */
export interface FingerprintState {
  /** The signals this page reads. */
  definitions: readonly SignalDefinition[];
  /** Whether a reading has started or finished. */
  status: ReadStatus;
  /** Results of the last finished reading, in definition order; empty before the first. */
  results: readonly SignalResult[];
  /** The browser ID of the last finished reading (12 hex characters); `null` before or if none. */
  fingerprintId: string | null;
  /** What the edge worker saw during the last finished reading; `null` before or if unreachable. */
  serverInfo: InfoResponse | null;
  /**
   * Marks a reading as started. Returns `false`, changing nothing, when one is already running, so
   * two callers (e.g. React's double effect in development) never read at the same time.
   */
  startReading: () => boolean;
  /** Stores a finished reading. */
  finishReading: (reading: FinishedReading) => void;
  /** The opt-in GPU timing test; kept apart from the reading, never part of the ID. */
  gpuTiming: GpuTimingState;
  /**
   * Marks the GPU timing test as running, stoppable through `controller`. Returns `false`, changing
   * nothing, when it already runs.
   */
  startGpuTiming: (controller: AbortController) => boolean;
  /** Stores the test's result, unless the run of `controller` is no longer the current one. */
  finishGpuTiming: (controller: AbortController, result: GpuTimingResult) => void;
  /** Stops a running GPU timing test (it then finishes as `cancelled`); does nothing otherwise. */
  cancelGpuTiming: () => void;
}

/** A fingerprint store. */
export type FingerprintStore = ReturnType<typeof createFingerprintStore>;

/**
 * Creates the store for the page's reading of the browser. Never persisted: the page promises to
 * store nothing, and a fresh visit must read the browser again to prove the ID comes back.
 *
 * @param definitions The signals to read; tests pass fakes.
 * @example
 * const store = createFingerprintStore(SIGNAL_DEFINITIONS);
 */
export function createFingerprintStore(definitions: readonly SignalDefinition[]) {
  return createStore<FingerprintState>()((set, get) => ({
    definitions,
    status: "idle",
    results: [],
    fingerprintId: null,
    serverInfo: null,
    startReading: () => {
      if (get().status === "reading") return false;
      set({ status: "reading" });
      return true;
    },
    finishReading: (reading) => set({ status: "done", ...reading }),
    gpuTiming: { phase: "idle" },
    startGpuTiming: (controller) => {
      if (get().gpuTiming.phase === "running") return false;
      set({ gpuTiming: { phase: "running", controller } });
      return true;
    },
    finishGpuTiming: (controller, result) => {
      const current = get().gpuTiming;
      if (current.phase === "running" && current.controller === controller) {
        set({ gpuTiming: { phase: "done", result } });
      }
    },
    cancelGpuTiming: () => {
      const current = get().gpuTiming;
      if (current.phase === "running") current.controller.abort();
    },
  }));
}
