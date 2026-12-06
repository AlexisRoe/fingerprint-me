import { cx } from "@/shared/utils/cx.utils";
import { STRENGTH_SCALE } from "@/signals/constants/strength.constants";
import type { Strength } from "@/signals/types/signal.types";
import "@/signals/components/strength-dots/strength-dots.component.css";

/** Props of {@link StrengthDots}. */
export interface StrengthDotsProps {
  /** The rating. */
  value: Strength;
  /** Colour of the filled steps: accent for identifying power, ink for stability. */
  tone: "accent" | "ink";
  /** What the dots say in words, e.g. "Identifies: 3 of 5"; read by screen readers. */
  label: string;
}

/** A 0–5 rating shown as a bar of five steps, read out as text. */
export function StrengthDots({ value, tone, label }: StrengthDotsProps) {
  return (
    <span className="fpm-strength-dots" role="img" aria-label={label}>
      {Array.from({ length: STRENGTH_SCALE }, (_, index) => (
        <span
          // The dots are positions on a fixed scale.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above
          key={index}
          className={cx("fpm-strength-dots__dot", [
            `fpm-strength-dots__dot--${tone}`,
            index < value,
          ])}
        />
      ))}
    </span>
  );
}
