import type { InfoResponse } from "@/shared/types/api.types";
import type { SignalResult } from "@/signals/types/signal.types";

/** Where reading the signals stands: not started, running, or finished. */
export type ReadStatus = "idle" | "reading" | "done";

/** An anti-fingerprinting protection the page can recognise. */
export type Protection = "brave" | "randomised" | "resistFingerprinting";

/** One line of the fingerprint drawing. */
export interface DrawingStroke {
  /** SVG path data in the drawing's 260 × 300 coordinate space, e.g. `"M 12 30 L 14 31 …"`. */
  path: string;
  /** Drawn thicker in the accent colour; a few lines per drawing are. */
  accent: boolean;
}

/** A finished reading, as the store keeps it. */
export interface FinishedReading {
  /** Results in definition order. */
  results: readonly SignalResult[];
  /** The browser ID (12 hex characters), or `null` when none could be computed. */
  fingerprintId: string | null;
  /** What the edge worker saw during this reading, validated; `null` when it could not be asked. */
  serverInfo: InfoResponse | null;
}

/**
 * What "Read again" found: `same` ID as before, a `changed` ID (something randomises signals),
 * `first` reading, `noId` (no ID could be computed), or `busy` (a reading was already running).
 */
export type ReadAgainOutcome = "same" | "changed" | "first" | "noId" | "busy";
