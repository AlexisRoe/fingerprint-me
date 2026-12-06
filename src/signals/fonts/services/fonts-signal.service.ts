import {
  FONT_BASES,
  FONT_CANDIDATES,
  FONT_TEST_SIZE_PX,
  FONT_TEST_TEXT,
} from "@/signals/fonts/constants/fonts.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the fonts signal uses. */
export interface FontsSource {
  /** The page's `document`, to create an off-screen canvas for measuring. */
  document?: Pick<Document, "createElement">;
}

/**
 * Finds which of about 120 fonts are installed by measuring a text in each font with a generic
 * fallback: an installed font changes the width. Installed fonts reveal software (Office, Adobe,
 * language packs). Measured on an off-screen canvas, nothing is drawn. The value is the sorted list
 * of found fonts. `unsupported` without a 2D canvas.
 *
 * @param candidates Fonts to test; defaults to the built-in list.
 * @example
 * await collectFonts(); // summary "38 of 120 tested found"
 */
export async function collectFonts(
  source: FontsSource = globalThis as unknown as FontsSource,
  candidates: readonly string[] = FONT_CANDIDATES,
): Promise<SignalReading> {
  const canvas = source.document?.createElement("canvas") as HTMLCanvasElement | undefined;
  const context = canvas?.getContext("2d");
  if (!context) return { status: "unsupported" };

  const widthIn = (family: string) => {
    context.font = `${FONT_TEST_SIZE_PX}px ${family}`;
    return context.measureText(FONT_TEST_TEXT).width;
  };
  const baseWidths = FONT_BASES.map((base) => [base, widthIn(base)] as const);
  const found = candidates
    .filter((font) => baseWidths.some(([base, width]) => widthIn(`"${font}", ${base}`) !== width))
    .sort();

  return {
    status: "ok",
    value: found,
    summary: { key: "fonts", params: { found: found.length, tested: candidates.length } },
  };
}
