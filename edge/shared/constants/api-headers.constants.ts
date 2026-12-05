/**
 * Headers of every API response. `public/_headers` only applies to static assets, so the worker sets
 * its own: never cache (the body is about one visitor), never sniff, never render or frame the JSON,
 * never send it to another origin.
 */
export const API_RESPONSE_HEADERS: Readonly<Record<string, string>> = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "cross-origin-resource-policy": "same-origin",
};
