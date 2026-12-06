/** Longest a single signal may take before it counts as `failed`, in milliseconds. */
export const SIGNAL_TIMEOUT_MS = 3000;

/**
 * Bits at which the hero's "identifying power" bar is full. Chosen above the 33 bits needed to single
 * out one person among 8 billion, so typical unprotected browsers land between 70 and 100 %.
 */
export const MAX_IDENTIFYING_BITS = 44;

/** Number of hex characters of the SHA-256 shown as the browser ID (48 bits, `xxxx xxxx xxxx`). */
export const FINGERPRINT_ID_LENGTH = 12;
