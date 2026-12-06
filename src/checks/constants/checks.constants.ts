/**
 * Storage quota below which a private window is likely, in GB. Chromium and Firefox offer private
 * windows a small, memory-bound quota, normal windows a share of the free disk (usually many GB).
 * A heuristic: shown as a hint, never as a mismatch.
 */
export const PRIVATE_WINDOW_QUOTA_GB = 1;

/** Longest piece of request data (a header) shown in a check's explanation, in characters. */
export const MAX_SHOWN_TEXT_LENGTH = 80;

/** Brand names Chromium adds to its client hints to keep parsers honest (GREASE), e.g. "Not A(Brand". */
export const GREASE_BRAND_PATTERN = /not.?a.?brand/i;

/** The symbol next to each outcome; decorative, the outcome is also written out. */
export const OUTCOME_SYMBOLS = {
  consistent: "✓",
  mismatch: "!",
  info: "i",
  unknown: "–",
} as const;

/** Decorative symbol of a check that waits for the reading. */
export const PENDING_SYMBOL = "…";

/** Patched API names a check explanation lists before it shortens the list with "…". */
export const SHOWN_PATCHED_APIS = 3;

/**
 * How much longer than Cloudflare's own round trip the page may wait for `/api/info` before the gap
 * counts as a hint of a proxy, in milliseconds. Generous, because a busy page and the browser's own
 * request handling add time too.
 */
export const RTT_GAP_THRESHOLD_MS = 50;
