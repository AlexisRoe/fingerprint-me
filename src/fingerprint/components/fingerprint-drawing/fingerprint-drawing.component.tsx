import { type CSSProperties, useId } from "react";
import { useTranslation } from "react-i18next";
import {
  DRAWING_TIP,
  DRAWING_VIEWBOX,
} from "@/fingerprint/constants/fingerprint-drawing.constants";
import type { DrawingStroke } from "@/fingerprint/types/fingerprint.types";
import { cx } from "@/shared/utils/cx.utils";
import "@/fingerprint/components/fingerprint-drawing/fingerprint-drawing.component.css";

/** Props of {@link FingerprintDrawing}. */
export interface FingerprintDrawingProps {
  /** The ridge lines to draw (see `drawFingerprint`). */
  strokes: readonly DrawingStroke[];
  /** Shows the drawing faded, e.g. while the browser is being read. */
  pending?: boolean;
  /**
   * Draws the ridges one after another instead of all at once, e.g. while the page loads; still
   * drawn at once when the visitor prefers reduced motion. Off by default.
   */
  animated?: boolean;
  /**
   * `large` fills the width it is given up to a poster size, for the hero; `regular` is a small, fixed
   * size. `regular` by default.
   */
  size?: "regular" | "large";
}

/** The custom property an animated ridge carries for its CSS delay. */
interface RidgeStyle {
  /** Zero-based position of the ridge in the drawing order. */
  "--fpm-ridge-index": number;
}

/** Inline style of an animated ridge: its position in the drawing order, read by the CSS delay. */
function ridgeStyle(index: number): CSSProperties {
  const style: RidgeStyle = { "--fpm-ridge-index": index };
  return style as CSSProperties;
}

/** A fingertip drawn from the visitor's ID, clipped to a fingertip outline. */
export function FingerprintDrawing({
  strokes,
  pending = false,
  animated = false,
  size = "regular",
}: FingerprintDrawingProps) {
  const { t } = useTranslation();
  const clipId = useId();

  return (
    <svg
      className={cx(
        "fpm-fingerprint-drawing",
        ["fpm-fingerprint-drawing--pending", pending],
        ["fpm-fingerprint-drawing--animated", animated],
        ["fpm-fingerprint-drawing--large", size === "large"],
      )}
      viewBox={`0 0 ${DRAWING_VIEWBOX.width} ${DRAWING_VIEWBOX.height}`}
      fill="none"
      strokeLinecap="round"
      role="img"
      aria-label={t("card.drawn")}
    >
      <defs>
        <clipPath id={clipId}>
          <ellipse
            cx={DRAWING_TIP.cx}
            cy={DRAWING_TIP.cy}
            rx={DRAWING_TIP.rx}
            ry={DRAWING_TIP.ry}
          />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {strokes.map((stroke, index) => (
          <path
            // Strokes have no identity beyond their position; the list is regenerated as a whole.
            // biome-ignore lint/suspicious/noArrayIndexKey: see above
            key={index}
            d={stroke.path}
            // A unit length lets the CSS draw every ridge with the same dash, whatever its size.
            pathLength={animated ? 1 : undefined}
            style={animated ? ridgeStyle(index) : undefined}
            className={cx("fpm-fingerprint-drawing__ridge", [
              "fpm-fingerprint-drawing__ridge--accent",
              stroke.accent,
            ])}
          />
        ))}
      </g>
    </svg>
  );
}
