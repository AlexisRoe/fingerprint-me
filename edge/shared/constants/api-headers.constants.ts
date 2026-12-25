/**
 * HSTS policy of the whole site: HTTPS only for two years, subdomains included. No `preload`,
 * because browsers accept only registrable domains on that list, and this site is a subdomain. Must
 * equal `Strict-Transport-Security` in `public/_headers` (checked end-to-end in `e2e/api.spec.ts`).
 */
export const STRICT_TRANSPORT_SECURITY = 'max-age=63072000; includeSubDomains'

/**
 * Headers of every API response. `public/_headers` only applies to static assets, so the worker sets
 * its own: never cache (the body is about one visitor), never sniff, never render or frame the JSON
 * (`x-frame-options` for browsers that ignore CSP `frame-ancestors`), never send it to another
 * origin, and only over HTTPS.
 */
export const API_RESPONSE_HEADERS: Readonly<Record<string, string>> = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  'cross-origin-resource-policy': 'same-origin',
  'x-frame-options': 'DENY',
  'strict-transport-security': STRICT_TRANSPORT_SECURITY,
}
