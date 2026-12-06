/**
 * Media query that matches when the visitor asked the system for less motion. Animations that are
 * also timed in script (e.g. the first-load overlay's fade) check it to skip their wait.
 */
export const REDUCED_MOTION_MEDIA_QUERY = "(prefers-reduced-motion: reduce)";
