import { CSS_FEATURE_TESTS } from "@/shared/constants/css-probe-catalogue.constants";
import type { CollectContext, SignalReading } from "@/signals/types/signal.types";

/**
 * Which newer CSS features the browser knows, decided by its styling alone (`@supports` rules of the
 * CSS-only probe; no script evaluates a condition). The pattern pins down the engine and often the
 * exact release. The card shows e.g. "41 of 44 new features". `failed` when the probe could not run,
 * `blocked` when no feature answer arrived (style images blocked).
 *
 * @example
 * await collectCssFeatures({ cssProbe: createCssProbeLoader() });
 */
export async function collectCssFeatures(
  context: Pick<CollectContext, "cssProbe">,
): Promise<SignalReading> {
  const hits = await context.cssProbe();
  if (!hits) return { status: "failed" };
  const answered = CSS_FEATURE_TESTS.filter((test) => hits[test.id]?.length);
  if (answered.length === 0) return { status: "blocked" };

  const supported = answered
    .filter((test) => hits[test.id]?.includes("yes"))
    .map((test) => test.id);
  const unsupported = answered
    .filter((test) => !hits[test.id]?.includes("yes"))
    .map((test) => test.id);
  return {
    status: "ok",
    value: { supported, unsupported },
    summary: {
      key: "cssFeatures",
      params: { supported: supported.length, tested: answered.length },
    },
  };
}
