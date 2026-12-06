/** Keystrokes needed before the typing rhythm is shown. */
export const MIN_KEYSTROKES = 10;

/** Pointer samples needed before the movement is described. */
export const MIN_POINTER_SAMPLES = 20;

/** Most keystrokes and pointer samples kept per attempt; older ones are dropped (memory bound). */
export const MAX_BEHAVIOUR_EVENTS = 600;

/** Longest a key may be held to count, in ms; longer is a held key, not typing rhythm. */
export const MAX_DWELL_MS = 1000;

/** Longest gap between two keys that still counts, in ms; longer is a pause, not rhythm. */
export const MAX_FLIGHT_MS = 2000;

/** A pause between pointer samples longer than this starts a new stroke, in ms. */
export const POINTER_PAUSE_MS = 150;

/** Shortest stroke, in CSS pixels, whose straightness is judged. */
export const MIN_STROKE_PX = 80;

/**
 * Spread (median absolute deviation) of the gaps between keys below which typing is too regular for
 * a person, in ms. People vary by tens of milliseconds; scripts with a fixed delay by about none.
 */
export const REGULAR_FLIGHT_SPREAD_MS = 5;

/** Median key hold below which keys are pressed "instantly", as scripts do, in ms. People: ~60–150. */
export const INSTANT_DWELL_MS = 8;

/** Straightness (0–1) above which pointer strokes are ruler-straight, as scripted moves are. */
export const STRAIGHT_STROKE_RATIO = 0.995;

/**
 * Share of pointer steps that happen at the same millisecond above which the pointer "teleports",
 * as synthetic moves do; real pointers report at the screen's rate.
 */
export const INSTANT_MOVE_SHARE = 0.5;

/** Speed variation (spread relative to median) below which the pointer moves at a machine-constant speed. */
export const CONSTANT_SPEED_VARIATION = 0.05;
