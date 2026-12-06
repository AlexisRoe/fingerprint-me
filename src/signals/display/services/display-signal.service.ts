import { CSS_MEDIA_TESTS } from "@/shared/constants/css-probe-catalogue.constants";
import { GAMUT_LABELS } from "@/signals/display/constants/display.constants";
import type { CollectContext, SignalReading, ValueKey } from "@/signals/types/signal.types";

/** The card's word for the colour scheme. */
function schemeToken(values: readonly string[] | undefined): ValueKey {
  if (values?.includes("dark")) return "displayDark";
  if (values?.includes("light")) return "displayLight";
  return "displayUnknown";
}

/** The card's word for the motion preference. */
function motionToken(values: readonly string[] | undefined): ValueKey {
  if (values?.includes("reduce")) return "motionReduced";
  if (values?.includes("no-preference")) return "motionNormal";
  return "displayUnknown";
}

/**
 * The visitor's display settings (colour scheme, motion, contrast, transparency, forced colours,
 * colour range, HDR, pointer and hover, display mode), decided by the browser's styling alone
 * (`@media` rules of the CSS-only probe). The card shows e.g. "dark · normal motion · sRGB+P3".
 * `failed` when the probe could not run, `blocked` when no media answer arrived.
 *
 * @example
 * await collectDisplay({ cssProbe: createCssProbeLoader() });
 */
export async function collectDisplay(
  context: Pick<CollectContext, "cssProbe">,
): Promise<SignalReading> {
  const hits = await context.cssProbe();
  if (!hits) return { status: "failed" };
  const value: Record<string, string[]> = {};
  for (const test of CSS_MEDIA_TESTS) {
    const matched = test.values.filter((candidate) => hits[test.id]?.includes(candidate));
    if (matched.length > 0) value[test.id] = matched;
  }
  if (Object.keys(value).length === 0) return { status: "blocked" };

  const gamut = (value["color-gamut"] ?? []).map((id) => GAMUT_LABELS[id] ?? id).join("+");
  return {
    status: "ok",
    value,
    summary: {
      key: "display",
      params: {
        scheme: { token: schemeToken(value["color-scheme"]) },
        motion: { token: motionToken(value["reduced-motion"]) },
        gamut: gamut || "?",
      },
    },
  };
}
