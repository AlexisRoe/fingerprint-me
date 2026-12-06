/** Emoji measured; newer ones (and skin tones, flags, joined sequences) differ most between systems. */
export const EMOJI_SAMPLES = [
  "\u{1F600}",
  "\u{1F44B}\u{1F3FD}",
  "\u{1F469}\u{200D}\u{1F4BB}",
  "\u{1F3F3}\u{FE0F}\u{200D}\u{1F308}",
  "\u{1F1E9}\u{1F1EA}",
  "\u{1FAE0}",
  "\u{1FAE8}",
  "\u{1F426}\u{200D}\u{1F525}",
  "\u{1F642}\u{200D}\u{2194}\u{FE0F}",
  "\u{2764}\u{FE0F}",
  "\u{263A}",
  "\u{1F9D1}\u{1F3FF}\u{200D}\u{1F9B0}",
] as const;

/** Font size the emoji are measured at, in CSS pixels. */
export const EMOJI_FONT_SIZE_PX = 48;

/**
 * Font family of the measuring box: a generic family, so the boxes do not depend on whether the page's
 * own web font has finished loading (which changed the line height between reloads).
 */
export const EMOJI_FONT_FAMILY = "sans-serif";
