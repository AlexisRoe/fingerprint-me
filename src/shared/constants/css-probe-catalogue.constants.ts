/**
 * The CSS-only probe catalogue, shared by the edge worker (which turns it into a stylesheet and
 * accepts only these hits) and the app (which adds the probe elements and reads the result).
 * Identifiers are lowercase kebab-case; conditions are fixed CSS, never built from input.
 */

/** One `@supports` test: the browser fetches `…/hit/<id>/yes` or `…/hit/<id>/no`. */
export interface CssFeatureTest {
  /** Test identifier, used in class names and hit URLs. */
  id: string;
  /** The `@supports` condition, in parentheses or as `selector(…)`. */
  condition: string;
}

/** One `@media` test: the browser fetches `…/hit/<id>/<value>` for every value that matches. */
export interface CssMediaTest {
  /** Test identifier, used in class names and hit URLs. */
  id: string;
  /** The media feature, e.g. `prefers-color-scheme`. */
  feature: string;
  /** Every value of the feature; more than one may match (e.g. colour gamut). */
  values: readonly string[];
}

/** Newer CSS features; which ones a browser knows reveals its engine and release. */
export const CSS_FEATURE_TESTS: readonly CssFeatureTest[] = [
  { id: "grid", condition: "(display: grid)" },
  { id: "contents", condition: "(display: contents)" },
  { id: "aspect-ratio", condition: "(aspect-ratio: 1)" },
  { id: "inset", condition: "(inset: 0)" },
  { id: "container-queries", condition: "(container-type: inline-size)" },
  { id: "has", condition: "selector(:has(a))" },
  { id: "focus-visible", condition: "selector(:focus-visible)" },
  { id: "user-invalid", condition: "selector(:user-invalid)" },
  { id: "popover-open", condition: "selector(:popover-open)" },
  { id: "target-text", condition: "selector(::target-text)" },
  { id: "oklch", condition: "(color: oklch(0 0 0))" },
  { id: "color-mix", condition: "(color: color-mix(in srgb, red, blue))" },
  { id: "relative-color", condition: "(color: rgb(from red r g b))" },
  { id: "light-dark", condition: "(color: light-dark(red, blue))" },
  { id: "accent-color", condition: "(accent-color: red)" },
  { id: "text-wrap-balance", condition: "(text-wrap: balance)" },
  { id: "text-wrap-pretty", condition: "(text-wrap: pretty)" },
  { id: "text-box", condition: "(text-box: trim-both cap alphabetic)" },
  { id: "field-sizing", condition: "(field-sizing: content)" },
  { id: "anchor-positioning", condition: "(anchor-name: --a)" },
  { id: "view-transitions", condition: "(view-transition-name: a)" },
  { id: "scroll-timeline", condition: "(animation-timeline: scroll())" },
  { id: "content-visibility", condition: "(content-visibility: auto)" },
  { id: "backdrop-filter", condition: "(backdrop-filter: blur(1px))" },
  { id: "webkit-backdrop-filter", condition: "(-webkit-backdrop-filter: blur(1px))" },
  { id: "math-depth", condition: "(math-depth: 1)" },
  { id: "font-size-adjust", condition: "(font-size-adjust: 1)" },
  { id: "hyphenate-character", condition: "(hyphenate-character: auto)" },
  { id: "interpolate-size", condition: "(interpolate-size: allow-keywords)" },
  { id: "transition-behavior", condition: "(transition-behavior: allow-discrete)" },
  { id: "scrollbar-gutter", condition: "(scrollbar-gutter: stable)" },
  { id: "scrollbar-color", condition: "(scrollbar-color: red blue)" },
  { id: "initial-letter", condition: "(initial-letter: 2)" },
  { id: "moz-appearance", condition: "(-moz-appearance: none)" },
  { id: "webkit-touch-callout", condition: "(-webkit-touch-callout: none)" },
  { id: "zoom", condition: "(zoom: 1)" },
  { id: "reading-flow", condition: "(reading-flow: normal)" },
  { id: "corner-shape", condition: "(corner-shape: round)" },
  { id: "sibling-index", condition: "(width: calc(sibling-index() * 1px))" },
  { id: "contrast-color", condition: "(color: contrast-color(red))" },
  { id: "shape-function", condition: "(clip-path: shape(from 0 0, line to 1px 1px))" },
  { id: "typed-attr", condition: "(width: attr(data-x type(<length>)))" },
  { id: "dynamic-viewport", condition: "(height: 100dvh)" },
  { id: "nesting", condition: "selector(&)" },
];

/** User and display settings, read with media queries. */
export const CSS_MEDIA_TESTS: readonly CssMediaTest[] = [
  { id: "color-scheme", feature: "prefers-color-scheme", values: ["light", "dark"] },
  { id: "reduced-motion", feature: "prefers-reduced-motion", values: ["no-preference", "reduce"] },
  {
    id: "contrast",
    feature: "prefers-contrast",
    values: ["no-preference", "more", "less", "custom"],
  },
  {
    id: "reduced-transparency",
    feature: "prefers-reduced-transparency",
    values: ["no-preference", "reduce"],
  },
  { id: "forced-colors", feature: "forced-colors", values: ["none", "active"] },
  { id: "inverted-colors", feature: "inverted-colors", values: ["none", "inverted"] },
  { id: "color-gamut", feature: "color-gamut", values: ["srgb", "p3", "rec2020"] },
  { id: "dynamic-range", feature: "dynamic-range", values: ["standard", "high"] },
  { id: "pointer", feature: "pointer", values: ["none", "coarse", "fine"] },
  { id: "hover", feature: "hover", values: ["none", "hover"] },
  {
    id: "display-mode",
    feature: "display-mode",
    values: ["browser", "standalone", "minimal-ui", "fullscreen"],
  },
  { id: "update", feature: "update", values: ["none", "slow", "fast"] },
  { id: "scripting", feature: "scripting", values: ["none", "initial-only", "enabled"] },
];

/** Answers of a feature test. */
export const CSS_FEATURE_ANSWERS = ["yes", "no"] as const;

/** Path prefix of the probe endpoints: `/api/css/<token>/…`. */
export const CSS_PROBE_PATH_PREFIX = "/api/css/";

/** A probe token: a random (version 4) UUID in lowercase, made by the browser per reading. */
export const CSS_PROBE_TOKEN_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** BEM block of the probe container and its elements (`fpm-css-probe__<test>--<value>`). */
export const CSS_PROBE_BLOCK = "fpm-css-probe";
