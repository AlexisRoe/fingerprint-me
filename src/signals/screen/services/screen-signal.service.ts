import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the screen signal reads. */
export interface ScreenSource {
  /** `window.screen`; missing outside a browser window. */
  screen?: Pick<Screen, "width" | "height" | "availWidth" | "availHeight" | "colorDepth">;
  /** CSS pixel to device pixel ratio, e.g. 2 on a Retina display. */
  devicePixelRatio?: number;
}

/**
 * Reads the screen: size in CSS pixels, the area not taken by task bar or dock, colour depth and pixel
 * ratio. The card shows the size in device pixels ("3024 × 1964 at 2×, 30-bit colour"), which is what
 * identifies the monitor. `unsupported` when there is no `screen` object.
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
      colorDepth: screen.colorDepth,
      pixelRatio: ratio,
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
