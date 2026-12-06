import type { SignalReading, ValueKey } from "@/signals/types/signal.types";

/** The part of a `MediaQueryList` the signal uses. */
interface MediaQueryAnswer {
  /** Whether the media query applies. */
  matches: boolean;
}

/** The browser globals the touch signal reads. */
export interface TouchSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** Simultaneous touch points the screen supports; 0 without a touch screen. */
    maxTouchPoints?: number;
  };
  /** `window.matchMedia`, for the primary pointer's precision and hover ability. */
  matchMedia?: (query: string) => MediaQueryAnswer;
}

/** Precision of the primary pointer, as the `pointer` media feature reports it. */
type PointerKind = "fine" | "coarse" | "none";

/** Value text of each pointer kind. */
const POINTER_TOKENS: Readonly<Record<PointerKind, ValueKey>> = {
  fine: "pointerFine",
  coarse: "pointerCoarse",
  none: "pointerNone",
};

/**
 * Reads touch support (number of touch points), the primary pointer (fine mouse, coarse finger, or
 * none) and whether it can hover, and the most precise pointer and hover of any attached device
 * (`any-pointer`, `any-hover`), which reveal a mouse or pen attached to a tablet. Together they tell
 * phones, tablets and desktops apart. `unsupported`
 * without `navigator`.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectTouch(); // summary "no touch · fine pointer"
 */
export async function collectTouch(
  source: TouchSource = globalThis as unknown as TouchSource,
): Promise<SignalReading> {
  if (!source.navigator) return { status: "unsupported" };
  const points = source.navigator.maxTouchPoints ?? 0;
  const matches = (query: string) => source.matchMedia?.(query).matches ?? false;
  const pointerOf = (feature: "pointer" | "any-pointer"): PointerKind =>
    matches(`(${feature}: fine)`) ? "fine" : matches(`(${feature}: coarse)`) ? "coarse" : "none";
  const pointer = pointerOf("pointer");
  const params = { count: points, pointer: { token: POINTER_TOKENS[pointer] } };

  return {
    status: "ok",
    value: {
      maxTouchPoints: points,
      pointer,
      hover: matches("(hover: hover)"),
      anyPointer: pointerOf("any-pointer"),
      anyHover: matches("(any-hover: hover)"),
    },
    summary: points > 0 ? { key: "touchPoints", params } : { key: "touchNone", params },
  };
}
