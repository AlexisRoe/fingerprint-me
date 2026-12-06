import { createStore } from "zustand";
import type { ReadStatus } from "@/fingerprint/types/fingerprint.types";
import type { SignalDefinition, SignalResult } from "@/signals/types/signal.types";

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
  /**
   * Marks a reading as started. Returns `false`, changing nothing, when one is already running, so
   * two callers (e.g. React's double effect in development) never read at the same time.
   */
  startReading: () => boolean;
  /** Stores a finished reading. */
  finishReading: (results: readonly SignalResult[], fingerprintId: string | null) => void;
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
    startReading: () => {
      if (get().status === "reading") return false;
      set({ status: "reading" });
      return true;
    },
    finishReading: (results, fingerprintId) => set({ status: "done", results, fingerprintId }),
  }));
}
