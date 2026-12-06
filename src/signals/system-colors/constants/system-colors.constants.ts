/**
 * CSS system colour keywords, resolved by the browser from the operating system's theme. `AccentColor`
 * and `Highlight` follow the colour the user picked in the system settings.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/CSS/system-color
 */
export const SYSTEM_COLOR_KEYWORDS = [
  "AccentColor",
  "AccentColorText",
  "ActiveText",
  "ButtonBorder",
  "ButtonFace",
  "ButtonText",
  "Canvas",
  "CanvasText",
  "Field",
  "FieldText",
  "GrayText",
  "Highlight",
  "HighlightText",
  "LinkText",
  "Mark",
  "MarkText",
  "SelectedItem",
  "SelectedItemText",
  "VisitedText",
] as const;

/**
 * Viewport units measured, keyed by the name used in the reading: the viewport with the browser bars
 * shown (`svh`), hidden (`lvh`) and as it is now (`dvh`). They differ on phones only.
 */
export const VIEWPORT_UNITS = { svh: "100svh", lvh: "100lvh", dvh: "100dvh" } as const;

/** A computed colour as browsers write it: a colour function with numbers only, e.g. `rgb(0, 122, 255)`. */
export const COMPUTED_COLOR_PATTERN =
  /^(?:rgba?|color|hsla?|hwb|lab|lch|oklab|oklch)\([\w\s.,%/-]*\)$/;

/** A computed length in pixels, e.g. `"720px"`. */
export const COMPUTED_PIXELS_PATTERN = /^(\d+(?:\.\d+)?)px$/;
