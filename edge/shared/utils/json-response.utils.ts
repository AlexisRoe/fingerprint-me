import { API_RESPONSE_HEADERS } from "@edge/shared/constants/api-headers.constants";

/**
 * A JSON API response with the worker's security and no-cache headers. Use it for every `/api/*`
 * answer, errors included.
 *
 * @param extraHeaders Additional headers, e.g. `Allow` on a 405.
 * @example
 * jsonResponse({ error: "not_found" }, 404);
 */
export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Readonly<Record<string, string>> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...API_RESPONSE_HEADERS, ...extraHeaders },
  });
}
