/** How long a toast message stays visible, in milliseconds (long enough to read a sentence). */
export const TOAST_DURATION_MS = 4000;

/**
 * Shortest time the first-load overlay covers the page, in milliseconds, even when the browser is
 * read sooner: long enough to see the fingerprint being drawn instead of a flicker (issue #12).
 */
export const INITIAL_LOADING_MIN_MS = 1500;

/**
 * How long the first-load overlay fades out, in milliseconds. Keep in sync with the
 * `duration-300` class of the loading overlay, which plays the fade this waits for.
 */
export const LOADING_OVERLAY_FADE_MS = 300;
