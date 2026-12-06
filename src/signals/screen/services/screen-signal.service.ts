import type { SignalReading } from "@/signals/types/signal.types";
import { booleanOrNull, finiteOrNull } from "@/signals/utils/value-guards.utils";

/** The parts of `window.screen` the screen signal reads. */
export interface ScreenLike
  extends Pick<Screen, "width" | "height" | "availWidth" | "availHeight" | "colorDepth"> {
  /** Left edge of the usable area, in CSS pixels; a dock on the left moves it (Chromium, Firefox). */
  availLeft?: number;
  /** Top edge of the usable area, in CSS pixels; a menu bar or top taskbar moves it. */
  availTop?: number;
  /** Bits per pixel; equals `colorDepth` in every current browser, so a mismatch points to spoofing. */
  pixelDepth?: number;
  /** Whether the device has more than one screen (Chromium only). */
  isExtended?: boolean;
}

/** The browser globals the screen signal reads. */
export interface ScreenSource {
  /** `window.screen`; missing outside a browser window. */
  screen?: ScreenLike;
  /** CSS pixel to device pixel ratio, e.g. 2 on a Retina display. */
  devicePixelRatio?: number;
}

/**
 * Reads the screen: size in CSS pixels, the area not taken by task bar or dock and where it starts,
 * colour and pixel depth, pixel ratio and whether more screens are attached. The card shows the size
 * in device pixels ("3024 × 1964 at 2×, 30-bit colour"), which is what identifies the monitor. Values a
 * browser does not report are `null`. `unsupported` when there is no `screen` object.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectScreen(); // { status: "ok", value: { width: 1512, … }, summary: { key: "screen", … } }
 */
export async function collectScreen(
  source: ScreenSource = globalThis as unknown as ScreenSource,
): Promise<SignalReading> {
  const { screen } = source;
  if (!screen) return { status: "unsupported" };
  const ratio = source.devicePixelRatio ?? 1;

  return {
    status: "ok",
    value: {
      width: screen.width,
      height: screen.height,
      availWidth: screen.availWidth,
      availHeight: screen.availHeight,
      availLeft: finiteOrNull(screen.availLeft),
      availTop: finiteOrNull(screen.availTop),
      colorDepth: screen.colorDepth,
      pixelDepth: finiteOrNull(screen.pixelDepth),
      pixelRatio: ratio,
      isExtended: booleanOrNull(screen.isExtended),
    },
    summary: {
      key: "screen",
      params: {
        width: Math.round(screen.width * ratio),
        height: Math.round(screen.height * ratio),
        ratio: Math.round(ratio * 100) / 100,
        depth: screen.colorDepth,
      },
    },
  };
}
