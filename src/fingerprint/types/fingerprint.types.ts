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
