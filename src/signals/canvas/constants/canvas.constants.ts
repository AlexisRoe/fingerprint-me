/** Size of the text test drawing, in pixels. */
export const CANVAS_TEXT_SIZE = { width: 240, height: 60 } as const;

/** Size of the shape test drawing, in pixels. */
export const CANVAS_GEOMETRY_SIZE = { width: 122, height: 110 } as const;

/** Pangram with an emoji: exercises font fallback, hinting and colour emoji rendering. */
export const CANVAS_TEXT = "Cwm fjordbank gly \u{1F603}";

/** Hex characters of the text drawing's hash shown on the card. */
export const CANVAS_SHOWN_HASH_LENGTH = 12;
