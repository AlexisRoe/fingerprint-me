/** Longest a single signal may take before it counts as `failed`, in milliseconds. */
export const SIGNAL_TIMEOUT_MS = 3000;

/**
 * Bits at which the hero's "identifying power" bar is full. Chosen above the 33 bits needed to single
 * out one person among 8 billion, so typical unprotected browsers land between 70 and 100 %.
 */
export const MAX_IDENTIFYING_BITS = 44;

/** Number of hex characters of the SHA-256 shown as the browser ID (48 bits, `xxxx xxxx xxxx`). */
export const FINGERPRINT_ID_LENGTH = 12;

/** Longest the request to the edge worker (`/api/info`) may take, in milliseconds. */
export const SERVER_INFO_TIMEOUT_MS = 2500;

/** Longest WebRTC may take to gather its address candidates from the STUN server, in milliseconds. */
export const WEBRTC_GATHER_TIMEOUT_MS = 2000;

/**
 * Longest the CSS-only probe waits for its stylesheet and hits, in milliseconds; the result request
 * then gets `CSS_PROBE_RESULT_TIMEOUT_MS` of its own.
 */
export const CSS_PROBE_TIMEOUT_MS = 2000;

/**
 * Longest the CSS-only probe's result request may take, in milliseconds. Its own budget, so a page
 * busy with other signals past the probe's deadline still gets the answer.
 */
export const CSS_PROBE_RESULT_TIMEOUT_MS = 800;

/** Extra wait after the last expected probe hit, for media hits still in flight, in milliseconds. */
export const CSS_PROBE_SETTLE_MS = 150;

/**
 * Longest the voices signal waits for lazily loaded voices, in milliseconds. Chromium fills the list
 * late on a busy page; below `SIGNAL_TIMEOUT_MS` so an empty list still ends as `blocked`.
 */
export const VOICES_WAIT_MS = 2500;

/** How often the voices signal looks again for voices that appeared without an event, in ms. */
export const VOICES_POLL_MS = 100;

/** How often the GPU timing test measures each contention level per run (the median is kept). */
export const GPU_TIMING_REPEATS = 5;

/** How many times the GPU timing test runs, to show how stable the timing is. */
export const GPU_TIMING_RUNS = 2;

/** Longest the opt-in GPU timing test may take, in milliseconds. */
export const GPU_TIMING_BUDGET_MS = 2000;

/**
 * Median time of one test dispatch above which the GPU runs like a software renderer, in ms. Measured
 * in Chromium on one machine: 0.3 ms on an Apple M2 GPU (Metal), 4.6 ms on SwiftShader on the same
 * M2's CPU, a fast CPU, so slower machines widen the gap. 1.5 ms sits well apart from both.
 */
export const GPU_SOFTWARE_DISPATCH_MS = 1.5;

/**
 * Longest one media capability or DRM question may take, in milliseconds. Some browsers never answer a
 * DRM request; below `SIGNAL_TIMEOUT_MS` so the signal still ends with the answers it got.
 */
export const MEDIA_CAPABILITIES_TIMEOUT_MS = 1500;
