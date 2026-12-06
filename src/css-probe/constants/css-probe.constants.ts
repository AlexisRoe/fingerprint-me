/** How often the client checks whether the probe's hits have finished loading, in milliseconds. */
export const CSS_PROBE_POLL_MS = 50;

/**
 * Media tests every current engine answers (one of their values always matches), so the probe can
 * wait for them as it waits for the features. The others (e.g. `inverted-colors`) may match nothing
 * and are only collected if they arrived by then.
 */
export const CSS_PROBE_AWAITED_MEDIA_TESTS = [
  "color-scheme",
  "reduced-motion",
  "color-gamut",
  "pointer",
  "hover",
] as const;
