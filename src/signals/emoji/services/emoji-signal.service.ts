import {
  EMOJI_FONT_FAMILY,
  EMOJI_FONT_SIZE_PX,
  EMOJI_SAMPLES,
} from "@/signals/emoji/constants/emoji.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the emoji signal uses. */
export interface EmojiSource {
  /** The page's `document`, to add the hidden measuring box for a moment. */
  document?: Document;
}

/** A size rounded to two decimals. */
const round = (value: number) => Math.round(value * 100) / 100;

/**
 * Renders a set of emoji off-screen and measures each one's exact box. Every system ships its own
 * emoji font, so the sizes reveal the operating system and its version, and new emoji that are not
 * supported yet fall apart into several glyphs. The box is removed right away. `unsupported` without
 * a document body.
 *
 * @example
 * await collectEmoji(); // summary "9 sizes for 12 emoji · 😀 57.05 × 64 px"
 */
export async function collectEmoji(
  source: EmojiSource = globalThis as unknown as EmojiSource,
): Promise<SignalReading> {
  const document = source.document;
  if (!document?.body) return { status: "unsupported" };

  const box = document.createElement("div");
  box.setAttribute("aria-hidden", "true");
  box.style.position = "absolute";
  box.style.insetInlineStart = "-9999px";
  box.style.fontSize = `${EMOJI_FONT_SIZE_PX}px`;
  box.style.fontFamily = EMOJI_FONT_FAMILY;
  box.style.lineHeight = "normal";
  // Inherited from the page otherwise: a new page design would then give every visitor a new ID.
  box.style.fontWeight = "400";
  box.style.fontStyle = "normal";
  box.style.fontStretch = "normal";
  box.style.letterSpacing = "normal";
  box.style.wordSpacing = "normal";
  box.style.whiteSpace = "nowrap";
  const spans = EMOJI_SAMPLES.map((emoji) => {
    const span = document.createElement("span");
    span.textContent = emoji;
    box.append(span);
    return span;
  });
  document.body.append(box);

  try {
    const sizes = spans.map((span) => {
      const rect = span.getBoundingClientRect();
      return [round(rect.width), round(rect.height)] as const;
    });
    const [first] = sizes;
    if (!first || sizes.every(([width, height]) => width === 0 && height === 0)) {
      return { status: "unsupported" };
    }
    const distinct = new Set(sizes.map((size) => size.join("x"))).size;

    return {
      status: "ok",
      value: sizes.map((size) => [...size]),
      summary: {
        key: "emoji",
        params: { count: distinct, emojis: sizes.length, width: first[0], height: first[1] },
      },
    };
  } finally {
    box.remove();
  }
}
