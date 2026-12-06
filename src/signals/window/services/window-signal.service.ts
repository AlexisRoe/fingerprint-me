import type { SignalReading } from "@/signals/types/signal.types";
import { finiteOrNull, textOrNull } from "@/signals/utils/value-guards.utils";

/** The screen orientation, as `screen.orientation` reports it. */
export interface OrientationLike {
  /** E.g. `"landscape-primary"` or `"portrait-secondary"`. */
  type?: string;
  /** Rotation from the natural orientation in degrees: 0, 90, 180 or 270. */
  angle?: number;
}

/** The browser globals the window signal reads. */
export interface WindowSource {
  /** Width of the page area, in CSS pixels. */
  innerWidth?: number;
  /** Height of the page area, in CSS pixels. */
  innerHeight?: number;
  /** Width of the whole browser window including its frame, in CSS pixels. */
  outerWidth?: number;
  /** Height of the whole browser window including tabs and toolbars, in CSS pixels. */
  outerHeight?: number;
  /** Distance of the window from the left edge of the screen, in CSS pixels. */
  screenX?: number;
  /** Distance of the window from the top edge of the screen, in CSS pixels. */
  screenY?: number;
  /** `window.screen`, for its orientation. */
  screen?: {
    /** Missing in older Safari. */
    orientation?: OrientationLike;
  };
}

/**
 * Reads the browser window: the page size, the whole window size (the difference is the height of tabs,
 * toolbars and bookmarks bar), where the window sits on the screen and the screen orientation. It
 * changes whenever the window is moved or resized, so it is shown but kept out of the ID; within one
 * visit it links tabs and frames of the same window. Values a browser does not report are `null`.
 * `unsupported` without a page size.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectWindow(); // summary "1280 × 720 page · 88 px of browser bars · at 120, 25"
 */
export async function collectWindow(
  source: WindowSource = globalThis as unknown as WindowSource,
): Promise<SignalReading> {
  const innerWidth = finiteOrNull(source.innerWidth);
  const innerHeight = finiteOrNull(source.innerHeight);
  if (innerWidth === null || innerHeight === null) return { status: "unsupported" };
  const outerHeight = finiteOrNull(source.outerHeight);
  const screenX = finiteOrNull(source.screenX);
  const screenY = finiteOrNull(source.screenY);
  const orientation = source.screen?.orientation;

  return {
    status: "ok",
    value: {
      innerWidth,
      innerHeight,
      outerWidth: finiteOrNull(source.outerWidth),
      outerHeight,
      screenX,
      screenY,
      orientation: textOrNull(orientation?.type),
      orientationAngle: finiteOrNull(orientation?.angle),
    },
    summary: {
      key: "window",
      params: {
        width: innerWidth,
        height: innerHeight,
        // Hidden or zoomed windows report an outer size smaller than the page; show no bars then.
        chromeHeight: Math.max(0, (outerHeight ?? 0) - innerHeight),
        x: screenX ?? "?",
        y: screenY ?? "?",
      },
    },
  };
}
