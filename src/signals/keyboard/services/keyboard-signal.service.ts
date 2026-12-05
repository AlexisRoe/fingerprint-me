import { LAYOUT_KEYS, LAYOUT_NAME_KEYS } from "@/signals/keyboard/constants/keyboard.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the keyboard signal reads. */
export interface KeyboardSource {
  /** The browser's `navigator`. */
  navigator?: {
    /** The Keyboard API (Chromium only). */
    keyboard?: {
      /** Map from physical key code (e.g. `"KeyQ"`) to the character it types. */
      getLayoutMap?: () => Promise<ReadonlyMap<string, string>>;
    };
  };
}

/**
 * Reads which character the physical keys type, which reveals the national keyboard layout. The card
 * names it after the top letter row ("QWERTZ layout"). Chromium only: `unsupported` elsewhere,
 * `blocked` when the browser refuses (e.g. in a frame).
 *
 * @example
 * await collectKeyboard(); // summary "QWERTZ layout"
 */
export async function collectKeyboard(
  source: KeyboardSource = globalThis as unknown as KeyboardSource,
): Promise<SignalReading> {
  const keyboard = source.navigator?.keyboard;
  if (!keyboard?.getLayoutMap) return { status: "unsupported" };

  let map: ReadonlyMap<string, string>;
  try {
    map = await keyboard.getLayoutMap();
  } catch {
    return { status: "blocked" };
  }
  const value = Object.fromEntries(LAYOUT_KEYS.map((code) => [code, map.get(code) ?? null]));
  const layout = LAYOUT_NAME_KEYS.map((code) => map.get(code) ?? "?")
    .join("")
    .toUpperCase();

  return { status: "ok", value, summary: { key: "keyboard", params: { layout } } };
}
