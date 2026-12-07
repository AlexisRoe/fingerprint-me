import {
  CSS_FEATURE_ANSWERS,
  CSS_FEATURE_TESTS,
  CSS_MEDIA_TESTS,
  CSS_PROBE_BLOCK,
  CSS_PROBE_HIT_PARAMS,
  CSS_PROBE_HIT_PATH,
  CSS_PROBE_TOKEN_PATTERN,
} from "@/shared/constants/css-probe-catalogue.constants";

/** One hit read back from a hit URL: a catalogue test and the value it matched. */
export interface CssProbeHit {
  /** Test identifier from the catalogue. */
  test: string;
  /** The matched value: `yes`/`no` for features, the media value for media tests. */
  value: string;
}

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
 * value of each media test. The allowlist every hit is checked against.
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

/**
 * The URL a probe rule loads when its condition holds: the static hit file with the reading's token,
 * the test and the value in the query (see `CSS_PROBE_HIT_PATH`). Only catalogue hits and valid
 * tokens are accepted, so the URL is always safe to embed in the stylesheet's `url("…")`.
 *
 * @throws {Error} when the token is not a lowercase UUID v4 or the hit is not in the catalogue.
 * @example
 * buildCssProbeHitUrl("3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b", "grid", "yes");
 * // "/css-probe/hit.gif?t=3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b&test=grid&value=yes"
 */
export function buildCssProbeHitUrl(token: string, test: string, value: string): string {
  if (!CSS_PROBE_TOKEN_PATTERN.test(token)) throw new Error("invalid probe token");
  if (!isCssProbeTarget(test, value)) throw new Error("unknown probe hit");
  const query = new URLSearchParams({
    [CSS_PROBE_HIT_PARAMS.token]: token,
    [CSS_PROBE_HIT_PARAMS.test]: test,
    [CSS_PROBE_HIT_PARAMS.value]: value,
  });
  return `${CSS_PROBE_HIT_PATH}?${query}`;
}

/** The only value of query parameter `name`, or `null` when it is missing or repeated. */
function singleParam(params: URLSearchParams, name: string): string | null {
  const values = params.getAll(name);
  return values.length === 1 ? (values[0] ?? null) : null;
}

/**
 * Reads a hit back from a loaded URL (a Resource Timing entry name, untrusted). Accepts only a URL on
 * `origin` with exactly the hit path, no fragment, exactly the three hit parameters once each, the
 * expected token and a catalogue hit; everything else, malformed URLs included, gives `null`.
 *
 * @param url Absolute URL as the browser lists it.
 * @param token The token of the current reading; hits of other readings are ignored.
 * @param origin The page's origin, e.g. `https://fingerprint-me.mnrv.cc`.
 * @example
 * parseCssProbeHitUrl(
 *   "https://fingerprint-me.mnrv.cc/css-probe/hit.gif?t=3f2b…&test=grid&value=yes",
 *   "3f2b…",
 *   "https://fingerprint-me.mnrv.cc",
 * ); // { test: "grid", value: "yes" }
 */
export function parseCssProbeHitUrl(
  url: string,
  token: string,
  origin: string,
): CssProbeHit | null {
  if (!CSS_PROBE_TOKEN_PATTERN.test(token) || !URL.canParse(url)) return null;
  const parsed = new URL(url);
  if (parsed.origin !== origin || parsed.pathname !== CSS_PROBE_HIT_PATH || parsed.hash)
    return null;

  const params = parsed.searchParams;
  const names = Object.values(CSS_PROBE_HIT_PARAMS) as string[];
  if ([...params.keys()].some((name) => !names.includes(name))) return null;
  const hitToken = singleParam(params, CSS_PROBE_HIT_PARAMS.token);
  const test = singleParam(params, CSS_PROBE_HIT_PARAMS.test);
  const value = singleParam(params, CSS_PROBE_HIT_PARAMS.value);
  if (hitToken !== token || test === null || value === null) return null;
  return isCssProbeTarget(test, value) ? { test, value } : null;
}
