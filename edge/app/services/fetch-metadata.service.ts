import { ALLOWED_FETCH_SITES } from "@edge/app/constants/router.constants";

/**
 * Whether a request's `Sec-Fetch-Site` header allows it to reach the API. It stops other websites
 * from making their visitors' browsers call `/api/*` (hot-linking that burns quota and DNS lookups).
 * Browsers set this header themselves and pages cannot forge it; non-browser clients can, so this is
 * a browser-level gate only, paired with the rate limit.
 *
 * @param value The raw header value, or `null` when the request has none.
 * @returns `true` for `same-origin`, `none` and a missing header; `false` for anything else,
 *   including `same-site`, `cross-site`, empty, differently cased or unknown values.
 * @example
 * if (!isAllowedFetchSite(request.headers.get("sec-fetch-site"))) return forbidden();
 */
export function isAllowedFetchSite(value: string | null): boolean {
  return value === null || ALLOWED_FETCH_SITES.has(value);
}
