/**
 * Class names of the bait element. Ad blocker filter lists (EasyList and others) hide elements with
 * these names, so a hidden bait means a blocker is active.
 */
export const BAIT_CLASS_NAMES = "ad adsbox ad-banner ad-placement doubleclick sponsored-ad";

/** How long to let the blocker's cosmetic filters apply before measuring, in milliseconds. */
export const BAIT_SETTLE_MS = 100;
