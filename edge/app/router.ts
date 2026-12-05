import type { Env } from "@edge/app/types/env.types";
import { buildRequestInfo, type CfProperties } from "@edge/info/services/request-info.service";
import { type FetchFunction, lookupPtr } from "@edge/reverse-dns/clients/doh.client";
import { toPtrName } from "@edge/reverse-dns/services/ptr-name.service";
import { jsonResponse } from "@edge/shared/utils/json-response.utils";
import type { ApiErrorResponse } from "@/shared/types/api.types";

/** Path prefix of every API route; only these requests reach the worker (`run_worker_first`). */
const API_PREFIX = "/api/";

/** Path of the request-info echo. */
const INFO_PATH = "/api/info";

/** Methods the API answers; everything else gets 405. */
const ALLOWED_METHODS = "GET";

/** Dependencies of {@link routeRequest} that tests replace. */
export interface RouteDependencies {
  /** `fetch` for the reverse DNS lookup; the global one by default. */
  fetchFunction?: FetchFunction;
}

/** An error response; the body names the reason only, never internals. */
function errorResponse(error: ApiErrorResponse["error"], status: number, extra = {}): Response {
  return jsonResponse({ error } satisfies ApiErrorResponse, status, extra);
}

/** `GET /api/info`: what the edge sees about this request, with the IP's reverse DNS name. */
async function info(request: Request, dependencies: RouteDependencies): Promise<Response> {
  const cf = request.cf as CfProperties | undefined;
  const ptrName = toPtrName(request.headers.get("cf-connecting-ip") ?? "");
  const reverseDns = ptrName ? await lookupPtr(ptrName, dependencies.fetchFunction) : null;

  return jsonResponse(buildRequestInfo(request, cf, reverseDns));
}

/**
 * Answers one request to the worker. API routes:
 * - `GET /api/info` → 200 with an `InfoResponse`;
 * - any other method on `/api/*` → 405 with `Allow: GET`;
 * - unknown `/api/*` paths → 404.
 * Requests outside `/api/` are handed to the static assets. Nothing is logged or stored. Unexpected
 * errors become a 500 whose body says only `internal_error` (fail closed, no internals).
 *
 * @example
 * export default { fetch: (request, env) => routeRequest(request, env) };
 */
export async function routeRequest(
  request: Request,
  env: Env,
  dependencies: RouteDependencies = {},
): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith(API_PREFIX)) return env.ASSETS.fetch(request);

  try {
    if (request.method !== "GET") {
      return errorResponse("method_not_allowed", 405, { allow: ALLOWED_METHODS });
    }
    if (pathname === INFO_PATH) return await info(request, dependencies);
    return errorResponse("not_found", 404);
  } catch {
    return errorResponse("internal_error", 500);
  }
}
