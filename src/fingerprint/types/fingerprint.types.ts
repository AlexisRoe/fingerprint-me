import type { InfoResponse } from "@/shared/types/api.types";
import type { SignalResult, SignalSummary } from "@/signals/types/signal.types";
import type { GpuTimingResult } from "@/signals/webgpu-timing/types/gpu-timing.types";

/** Where reading the signals stands: not started, running, or finished. */
export type ReadStatus = "idle" | "reading" | "done";

/**
 * Where the first-load overlay is: `covering` the page while the first reading runs (at least
 * `INITIAL_LOADING_MIN_MS`), `leaving` while it fades out, `gone` for the rest of the visit.
 */
export type InitialLoadingPhase = "covering" | "leaving" | "gone";

/**
 * Where the visitor seems to be, as the ID card shows it: the location the server derived from the
 * IP address, or the time zone the device is set to when no location is known.
 */
export interface Whereabouts {
  /** Which signal it comes from: the server's IP `location`, or the device's `timezone`. */
  kind: "location" | "timezone";
  /** That signal's card text, e.g. "Berlin, DE" or "Europe/Berlin (UTC+01:00)". */
  summary: SignalSummary;
}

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

/** The opt-in GPU timing test has not been started (since the page loaded). */
export interface GpuTimingIdle {
  /** Not started. */
  phase: "idle";
}

/** The opt-in GPU timing test is running. */
export interface GpuTimingRunning {
  /** Running. */
  phase: "running";
  /** Stops this run. */
  controller: AbortController;
}

/** The opt-in GPU timing test has finished (in any way, including cancelled). */
export interface GpuTimingDone {
  /** Finished. */
  phase: "done";
  /** What it found. */
  result: GpuTimingResult;
}

/** Where the opt-in GPU timing test stands. It is never part of the ID or the bits. */
export type GpuTimingState = GpuTimingIdle | GpuTimingRunning | GpuTimingDone;
