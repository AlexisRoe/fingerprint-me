import {
  CSS_FEATURE_ANSWERS,
  CSS_FEATURE_TESTS,
  CSS_MEDIA_TESTS,
  CSS_PROBE_BLOCK,
} from "@/shared/constants/css-probe-catalogue.constants";

/** One possible hit of the probe: a test, one of its answers, and the element that fetches it. */
export interface CssProbeTarget {
  /** Test identifier. */
  test: string;
  /** Answer: `yes`/`no` for features, the media value for media tests. */
  value: string;
  /** Class of the probe element whose background image is the hit. */
  className: string;
}

/**
 * Every possible hit of the CSS probe, in catalogue order: two per feature test (`yes`, `no`), one per
 * value of each media test. The allowlist the worker checks hits against.
 *
 * @example
 * listCssProbeTargets()[0]; // { test: "grid", value: "yes", className: "fpm-css-probe__grid--yes" }
 */
export function listCssProbeTargets(): CssProbeTarget[] {
  const pairs = [
    ...CSS_FEATURE_TESTS.flatMap((test) => CSS_FEATURE_ANSWERS.map((value) => [test.id, value])),
    ...CSS_MEDIA_TESTS.flatMap((test) => test.values.map((value) => [test.id, value])),
  ] as Array<[string, string]>;
  return pairs.map(([test, value]) => ({
    test,
    value,
    className: `${CSS_PROBE_BLOCK}__${test}--${value}`,
  }));
}

/**
 * Whether a test and value are in the catalogue; anything else must be rejected.
 *
 * @example
 * isCssProbeTarget("grid", "yes"); // true
 * isCssProbeTarget("grid", "../x"); // false
 */
export function isCssProbeTarget(test: string, value: string): boolean {
  return listCssProbeTargets().some((target) => target.test === test && target.value === value);
}
