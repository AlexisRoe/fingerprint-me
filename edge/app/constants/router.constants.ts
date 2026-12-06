/**
 * `Sec-Fetch-Site` values the API accepts: the app's own requests (`same-origin`) and requests the
 * user typed or bookmarked (`none`). Browsers always send these lowercase. Requests without the header
 * (non-browser clients, old browsers) are accepted too; the rate limit covers them. See ADR 0009.
 * @see https://developer.mozilla.org/docs/Web/HTTP/Reference/Headers/Sec-Fetch-Site
 */
export const ALLOWED_FETCH_SITES: ReadonlySet<string> = new Set(["same-origin", "none"]);

/**
 * Seconds a client should wait after a 429 (`Retry-After`); matches the `API_LIMITER` period in
 * `wrangler.jsonc`.
 */
export const RATE_LIMIT_RETRY_AFTER_SECONDS = 60;

/**
 * Rate-limit key for requests without `cf-connecting-ip` (never the case behind Cloudflare). They
 * share one bucket instead of skipping the limit, so a missing header cannot bypass it.
 */
export const RATE_LIMIT_FALLBACK_KEY = "unknown";
