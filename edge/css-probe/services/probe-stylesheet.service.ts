import {
  CSS_FEATURE_TESTS,
  CSS_MEDIA_TESTS,
  CSS_PROBE_BLOCK,
  CSS_PROBE_TOKEN_PATTERN,
} from "@/shared/constants/css-probe-catalogue.constants";
import { buildCssProbeHitUrl } from "@/shared/utils/css-probe-catalogue.utils";

/** A rule giving the element of `test`/`value` the hit URL as its background image. */
function hitRule(token: string, test: string, value: string): string {
  const url = buildCssProbeHitUrl(token, test, value);
  return `.${CSS_PROBE_BLOCK}__${test}--${value} { background-image: url("${url}"); }`;
}

/**
 * The probe stylesheet for one reading: for every feature test an `@supports` rule and its `not`
 * twin, for every media value an `@media` rule, each loading a hit URL (the static hit file, see
 * `buildCssProbeHitUrl`) as a background image of its probe element. The browser fetches exactly the
 * URLs whose conditions are true, without any script taking part in the decision. Built only from the catalogue and the token, which must be a lowercase
 * UUID v4 (anything else throws), so no request data ever reaches the CSS.
 *
 * @throws {Error} when the token is not a valid probe token.
 * @example
 * buildProbeStylesheet("3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b");
 */
export function buildProbeStylesheet(token: string): string {
  if (!CSS_PROBE_TOKEN_PATTERN.test(token)) throw new Error("invalid probe token");

  const base = [
    `.${CSS_PROBE_BLOCK} { position: absolute; inset-inline-start: -9999px; inset-block-start: 0; overflow: hidden; }`,
    `.${CSS_PROBE_BLOCK} > * { inline-size: 1px; block-size: 1px; }`,
  ];
  const features = CSS_FEATURE_TESTS.flatMap(({ id, condition }) => [
    `@supports ${condition} { ${hitRule(token, id, "yes")} }`,
    `@supports not ${condition} { ${hitRule(token, id, "no")} }`,
  ]);
  const media = CSS_MEDIA_TESTS.flatMap(({ id, feature, values }) =>
    values.map((value) => `@media (${feature}: ${value}) { ${hitRule(token, id, value)} }`),
  );
  return `${[...base, ...features, ...media].join("\n")}\n`;
}
