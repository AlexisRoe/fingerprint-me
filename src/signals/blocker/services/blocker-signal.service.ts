import { BAIT_CLASS_NAMES, BAIT_SETTLE_MS } from "@/signals/blocker/constants/blocker.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the blocker signal uses. */
export interface BlockerSource {
  /** The page's `document`, to add and remove the bait. */
  document?: Document;
  /** Computed style, to see whether the bait was hidden. */
  getComputedStyle?: (element: Element) => Pick<CSSStyleDeclaration, "display" | "visibility">;
}

/** Waits `ms` milliseconds. */
const settle = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Detects a content blocker by adding an invisible bait element with ad-like class names for a moment
 * and checking whether it was hidden or removed. The bait is always removed again. `unsupported`
 * without a document body.
 *
 * @param settleMs How long to give the blocker to react, in milliseconds.
 * @example
 * await collectBlocker(); // summary "ad blocker detected"
 */
export async function collectBlocker(
  source: BlockerSource = globalThis as unknown as BlockerSource,
  settleMs = BAIT_SETTLE_MS,
): Promise<SignalReading> {
  const body = source.document?.body;
  if (!source.document || !body) return { status: "unsupported" };

  const bait = source.document.createElement("div");
  bait.className = BAIT_CLASS_NAMES;
  bait.setAttribute("aria-hidden", "true");
  bait.textContent = " ";
  // Off-screen, not display:none, so only a blocker's own rule can hide it.
  bait.style.position = "absolute";
  bait.style.insetInlineStart = "-9999px";
  body.append(bait);

  try {
    await settle(settleMs);
    const style = source.getComputedStyle?.(bait);
    const blocked =
      !bait.isConnected || style?.display === "none" || style?.visibility === "hidden";
    return {
      status: "ok",
      value: { blocked },
      summary: { key: blocked ? "blockerFound" : "blockerNone" },
    };
  } finally {
    bait.remove();
  }
}
