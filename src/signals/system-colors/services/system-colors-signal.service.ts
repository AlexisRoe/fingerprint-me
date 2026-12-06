import {
  COMPUTED_COLOR_PATTERN,
  COMPUTED_PIXELS_PATTERN,
  SYSTEM_COLOR_KEYWORDS,
  VIEWPORT_UNITS,
} from "@/signals/system-colors/constants/system-colors.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the system colours signal uses. */
export interface SystemColorsSource {
  /** The page's `document`, to add a hidden probe element for a moment. */
  document?: Document;
  /** Resolves the probe's styles. */
  getComputedStyle?: (element: HTMLElement) => CSSStyleDeclaration;
  /** Tells which keywords and units the browser knows. */
  CSS?: {
    /** Whether `value` is valid for `property`. */
    supports: (property: string, value: string) => boolean;
  };
}

/** The resolved colour, or `null` when it is not a plain colour value. */
const colorOrNull = (value: string) => (COMPUTED_COLOR_PATTERN.test(value) ? value : null);

/** The resolved height in pixels, or `null` when it is not a plain pixel value. */
const pixelsOrNull = (value: string) => {
  const match = COMPUTED_PIXELS_PATTERN.exec(value);
  return match ? Number(match[1]) : null;
};

/**
 * Asks the browser how it resolves the CSS system colours (the operating system's theme: accent colour,
 * text selection colour, button and field colours) and how tall the small, large and dynamic viewports
 * are. The accent and highlight colours follow what the user picked in the system settings, which few
 * people change, so a changed one is rare. A switch to dark mode changes the colours, which keeps the
 * signal out of the ID. A keyword the browser does not know is `null`. `unsupported` without a page or
 * `CSS.supports`, `failed` when the styles cannot be read.
 *
 * @param source Defaults to the browser window; tests pass a fake.
 * @example
 * await collectSystemColors(); // summary "accent rgb(0, 122, 255) · highlight rgb(179, 215, 255)"
 */
export async function collectSystemColors(
  source: SystemColorsSource = globalThis as unknown as SystemColorsSource,
): Promise<SignalReading> {
  const { document, getComputedStyle, CSS } = source;
  if (!document?.body || !getComputedStyle || typeof CSS?.supports !== "function") {
    return { status: "unsupported" };
  }

  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.position = "absolute";
  probe.style.insetInlineStart = "-9999px";
  probe.style.width = "1px";
  document.body.append(probe);
  try {
    const resolve = (property: "color" | "height", value: string) => {
      if (!CSS.supports(property, value)) return null;
      probe.style.setProperty(property, value);
      return getComputedStyle(probe)[property];
    };
    const colors = Object.fromEntries(
      SYSTEM_COLOR_KEYWORDS.map((keyword) => {
        const resolved = resolve("color", keyword);
        return [keyword, resolved === null ? null : colorOrNull(resolved)];
      }),
    );
    const viewport = Object.fromEntries(
      Object.entries(VIEWPORT_UNITS).map(([name, unit]) => {
        const resolved = resolve("height", unit);
        return [name, resolved === null ? null : pixelsOrNull(resolved)];
      }),
    );
    const shown = (color: string | null | undefined) => color ?? { token: "notSupported" as const };

    return {
      status: "ok",
      value: { colors, viewport },
      summary: {
        key: "systemColors",
        params: { accent: shown(colors.AccentColor), highlight: shown(colors.Highlight) },
      },
    };
  } catch {
    return { status: "failed" };
  } finally {
    probe.remove();
  }
}
