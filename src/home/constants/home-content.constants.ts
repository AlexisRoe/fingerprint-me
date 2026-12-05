/** Keys of the three "How this page works" columns, in display order (texts under `how.items`). */
export const HOW_IT_WORKS_ITEMS = ["tracker", "nothingStored", "server"] as const;

/** Keys of the four "What fingerprinting means for you" cards, in display order (`meaning.items`). */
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
 * Ranking and strengths follow the research in `concept/` (Appendix B: Tor > Mullvad + VPN > Brave >
 * Safari / Firefox Strict > blockers > habits).
 */
export const PROTECTION_LADDER: readonly ProtectionRung[] = [
  { id: "tor", strength: 98 },
  { id: "mullvad", strength: 86 },
  { id: "brave", strength: 70 },
  { id: "safariFirefox", strength: 55 },
  { id: "blocker", strength: 35 },
  { id: "habits", strength: 15 },
];
