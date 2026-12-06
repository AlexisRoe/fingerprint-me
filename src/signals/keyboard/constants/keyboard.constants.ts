/** The top letter row; its characters name the layout (QWERTY, QWERTZ, AZERTY…). */
export const LAYOUT_NAME_KEYS = ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY"] as const;

/** Physical keys whose characters differ most between national layouts. */
export const LAYOUT_KEYS = [
  ...LAYOUT_NAME_KEYS,
  "KeyA",
  "KeyM",
  "KeyZ",
  "Semicolon",
  "Quote",
  "BracketLeft",
  "BracketRight",
  "Backquote",
  "Backslash",
  "IntlBackslash",
  "Minus",
  "Equal",
  "Slash",
  "Digit2",
] as const;
