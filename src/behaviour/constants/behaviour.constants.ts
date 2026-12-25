/**
 * Largest timestamp (ms on the page clock, about 115 days) the demo accepts; anything larger, negative
 * or not finite is a broken or forged event and is dropped.
 */
export const MAX_EVENT_TIME_MS = 1e10
