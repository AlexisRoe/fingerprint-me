/**
 * Keys of the three "How this page works" steps (texts under `how.items`), in the order things happen:
 * the page reads the browser, the server adds what only it sees, and in the end nothing is kept.
 */
export const HOW_IT_WORKS_ITEMS = ["tracker", "server", "nothingStored"] as const;

/**
 * Rows of the comparison between a cookie and a fingerprint, in display order (texts under
 * `meaning.comparison.rows`).
 */
export const COOKIE_COMPARISON_ROWS = ["clear", "privateWindow", "see", "block"] as const;

/** Keys of the four "What fingerprinting means for you" cards, in display order (`meaning.items`);
 * the first one is the large card. */
export const MEANING_ITEMS = ["survivesClearing", "linksSites", "silent", "protects"] as const;

/** One step of the "Ways to avoid it" ladder. */
export interface ProtectionRung {
  /** Key of the step's texts under `protect.rungs`. */
  id: "tor" | "mullvad" | "brave" | "safariFirefox" | "blocker" | "habits";
  /** How well the step protects against fingerprinting, in percent (0-100) of the strongest. */
  strength: number;
}

/**
 * Ways to avoid fingerprinting, from the most to the least effective, with their relative strength.
 * Ranking and strengths follow the research done before the first version (Tor > Mullvad + VPN >
 * Brave > Safari / Firefox Strict > blockers > habits).
 */
export const PROTECTION_LADDER: readonly ProtectionRung[] = [
  { id: "tor", strength: 98 },
  { id: "mullvad", strength: 86 },
  { id: "brave", strength: 70 },
  { id: "safariFirefox", strength: 55 },
  { id: "blocker", strength: 35 },
  { id: "habits", strength: 15 },
];
