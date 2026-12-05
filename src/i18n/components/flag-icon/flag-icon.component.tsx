import { useId } from "react";
import { FLAG_COLORS } from "@/i18n/constants/flag-colors.constants";
import type { FlagCode } from "@/i18n/types/language.types";
import { cx } from "@/shared/utils/cx.utils";
import "@/i18n/components/flag-icon/flag-icon.component.css";

/** Props of {@link FlagIcon}. */
export interface FlagIconProps {
  /** Which flag to draw. */
  flag: FlagCode;
  /** Extra class for sizing or spacing by the parent. */
  className?: string;
}

/**
 * A small country flag, drawn inline (emoji flags do not render on Windows, and an inline SVG needs no
 * request). Purely decorative: it is hidden from assistive technology, so the surrounding control
 * must carry the language name.
 *
 * @example
 * <FlagIcon flag="de" />
 */
export function FlagIcon({ flag, className }: FlagIconProps) {
  const clipId = useId();
  const classes = cx("fpm-flag-icon", [className ?? "", Boolean(className)]);

  if (flag === "de") {
    const { black, red, gold } = FLAG_COLORS.de;
    return (
      <svg className={classes} viewBox="0 0 5 3" aria-hidden="true" focusable="false">
        <rect width="5" height="1" fill={black} />
        <rect width="5" height="1" y="1" fill={red} />
        <rect width="5" height="1" y="2" fill={gold} />
      </svg>
    );
  }

  if (flag === "es") {
    const { red, yellow } = FLAG_COLORS.es;
    return (
      <svg className={classes} viewBox="0 0 4 2" aria-hidden="true" focusable="false">
        <rect width="4" height="2" fill={red} />
        <rect width="4" height="1" y="0.5" fill={yellow} />
      </svg>
    );
  }

  const { blue, red, white } = FLAG_COLORS.gb;
  return (
    <svg className={classes} viewBox="0 0 60 30" aria-hidden="true" focusable="false">
      <clipPath id={clipId}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <rect width="60" height="30" fill={blue} />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke={white} strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${clipId})`} stroke={red} strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke={white} strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke={red} strokeWidth="6" />
    </svg>
  );
}
