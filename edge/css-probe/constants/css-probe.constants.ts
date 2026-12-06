import { CSS_PROBE_PATH_PREFIX } from "@/shared/constants/css-probe-catalogue.constants";

/** How long a probe session accepts hits and keeps them for the result, in milliseconds. */
export const CSS_PROBE_SESSION_TTL_MS = 120_000;

/**
 * Probe routes below `/api/css/`: `<token>/probe.css`, `<token>/result` and
 * `<token>/hit/<test>/<value>`. Segments are matched loosely here and validated afterwards.
 */
export const CSS_PROBE_ROUTE = new RegExp(
  `^${CSS_PROBE_PATH_PREFIX}([^/]+)/(?:(probe\\.css)|(result)|hit/([^/]+)/([^/]+))$`,
);

/** Headers of the generated stylesheet: never cached (it embeds the token), never sniffed. */
export const STYLESHEET_HEADERS: Readonly<Record<string, string>> = {
  "content-type": "text/css; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cross-origin-resource-policy": "same-origin",
};

/** Headers of a recorded hit (an empty 204 answer to a CSS background image). */
export const HIT_HEADERS: Readonly<Record<string, string>> = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cross-origin-resource-policy": "same-origin",
};
