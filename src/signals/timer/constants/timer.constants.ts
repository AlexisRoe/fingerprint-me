/** Most clock reads the timer signal makes, so a frozen clock cannot stall the page. */
export const TIMER_SAMPLE_LIMIT = 100_000;

/** Clock steps observed before the smallest one is taken as the resolution. */
export const TIMER_STEPS = 20;
