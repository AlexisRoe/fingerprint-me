/**
 * Official colours of the flags shown in the phone language menu. They are artwork, not theme
 * colours, so they live here rather than in the design tokens.
 */
export const FLAG_COLORS = {
  /** Union Jack. */
  gb: { blue: "#012169", red: "#c8102e", white: "#ffffff" },
  /** Flag of Germany. */
  de: { black: "#000000", red: "#dd0000", gold: "#ffce00" },
  /** Flag of Spain (civil variant, without the coat of arms). */
  es: { red: "#aa151b", yellow: "#f1bf00" },
} as const;
