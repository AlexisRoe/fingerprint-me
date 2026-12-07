import { STRICT_TRANSPORT_SECURITY } from "@edge/shared/constants/api-headers.constants";
import { CSS_PROBE_PATH_PREFIX } from "@/shared/constants/css-probe-catalogue.constants";

/**
 * The only probe route below `/api/css/`: `<token>/probe.css`. The token is matched loosely here and
 * validated afterwards. Hits are static files and never reach the worker (ADR 0011).
 */
export const CSS_PROBE_ROUTE = new RegExp(`^${CSS_PROBE_PATH_PREFIX}([^/]+)/probe\\.css$`);

/** Headers of the generated stylesheet: never cached (it embeds the token), never sniffed, HTTPS only. */
export const STYLESHEET_HEADERS: Readonly<Record<string, string>> = {
  "content-type": "text/css; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cross-origin-resource-policy": "same-origin",
  "strict-transport-security": STRICT_TRANSPORT_SECURITY,
};
