import {
  RATE_LIMIT_FALLBACK_KEY,
  RATE_LIMIT_RETRY_AFTER_SECONDS,
} from "@edge/app/constants/router.constants";
import { isAllowedFetchSite } from "@edge/app/services/fetch-metadata.service";
import type { Env } from "@edge/app/types/env.types";
import {
  CSS_PROBE_ROUTE,
  HIT_HEADERS,
  STYLESHEET_HEADERS,
} from "@edge/css-probe/constants/css-probe.constants";
import { buildProbeStylesheet } from "@edge/css-probe/services/probe-stylesheet.service";
import { buildRequestInfo, type CfProperties } from "@edge/info/services/request-info.service";
import { type FetchFunction, lookupPtr } from "@edge/reverse-dns/clients/doh.client";
import { toPtrName } from "@edge/reverse-dns/services/ptr-name.service";
import { jsonResponse } from "@edge/shared/utils/json-response.utils";
import { CSS_PROBE_TOKEN_PATTERN } from "@/shared/constants/css-probe-catalogue.constants";
import type { ApiErrorResponse } from "@/shared/types/api.types";
import { isCssProbeTarget } from "@/shared/utils/css-probe-catalogue.utils";

/** Path prefix of every API route; only these requests reach the worker (`run_worker_first`). */
const API_PREFIX = "/api/";

/** Path of the request-info echo. */
const INFO_PATH = "/api/info";

/** Name of the worker's entry in the `Server-Timing` header of `/api/info`; the page reads it. */
const SERVER_TIMING_NAME = "edge";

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

/**
 * `GET /api/info`: what the edge sees about this request, with the IP's reverse DNS name. A
 * `Server-Timing: edge;dur=<ms>` header says how long the worker took (mostly the reverse lookup), so
 * the page can subtract it from its own timing of the request and compare the rest with the round trip
 * Cloudflare measured. Workers advance `Date.now()` only across I/O, which is exactly what is timed.
 */
async function info(request: Request, dependencies: RouteDependencies): Promise<Response> {
  const started = Date.now();
  const cf = request.cf as CfProperties | undefined;
  const ptrName = toPtrName(request.headers.get("cf-connecting-ip") ?? "");
  const reverseDns = ptrName ? await lookupPtr(ptrName, dependencies.fetchFunction) : null;
  const duration = Math.max(0, Date.now() - started);

  return jsonResponse(buildRequestInfo(request, cf, reverseDns), 200, {
    "server-timing": `${SERVER_TIMING_NAME};dur=${duration}`,
  });
}

/**
 * The CSS probe routes (`/api/css/<token>/…`), or `null` when the path is not one of them:
 * - `probe.css` → the session's probe stylesheet;
 * - `hit/<test>/<value>` → records the hit in the session, 204;
 * - `result` → the session's hits, once.
 * Tokens must be lowercase UUID v4 and hits must be in the catalogue; anything else is a 404.
 */
async function cssProbe(pathname: string, env: Env): Promise<Response | null> {
  const match = CSS_PROBE_ROUTE.exec(pathname);
  if (!match) return null;
  const [, token = "", stylesheet, result, test, value] = match;
  if (!CSS_PROBE_TOKEN_PATTERN.test(token)) return errorResponse("not_found", 404);
  if (stylesheet) return new Response(buildProbeStylesheet(token), { headers: STYLESHEET_HEADERS });

  const session = env.CSS_PROBE.get(env.CSS_PROBE.idFromName(token));
  if (result) return jsonResponse(await session.takeHits());
  if (!test || !value || !isCssProbeTarget(test, value)) return errorResponse("not_found", 404);
  await session.recordHit(test, value);
  return new Response(null, { status: 204, headers: HIT_HEADERS });
}

/**
 * Whether this request's IP is still under the API rate limit; counts the request as a side effect.
 * Requests without a connecting IP share one bucket, so a missing header cannot bypass the limit.
 */
async function withinRateLimit(request: Request, env: Env): Promise<boolean> {
  const key = request.headers.get("cf-connecting-ip") || RATE_LIMIT_FALLBACK_KEY;
  const { success } = await env.API_LIMITER.limit({ key });
  return success;
}

/**
 * Answers one request to the worker. Every `/api/*` request passes these gates first, in order:
 * - any method but GET → 405 with `Allow: GET`;
 * - `Sec-Fetch-Site` present and not `same-origin`/`none` (another site made the browser send it)
 *   → 403 `forbidden`;
 * - over the per-IP rate limit → 429 `too_many_requests` with `Retry-After: 60`, before any reverse
 *   lookup or Durable Object access.
 *
 * Then the API routes:
 * - `GET /api/info` → 200 with an `InfoResponse`;
 * - `GET /api/css/<token>/…` → the CSS probe (see `cssProbe`);
 * - unknown `/api/*` paths → 404.
 * Requests outside `/api/` are handed to the static assets. Nothing is logged or stored. Unexpected
 * errors, a failing rate limiter included, become a 500 whose body says only `internal_error` (fail
 * closed, no internals).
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
    if (!isAllowedFetchSite(request.headers.get("sec-fetch-site"))) {
      return errorResponse("forbidden", 403);
    }
    if (!(await withinRateLimit(request, env))) {
      return errorResponse("too_many_requests", 429, {
        "retry-after": String(RATE_LIMIT_RETRY_AFTER_SECONDS),
      });
    }
    if (pathname === INFO_PATH) return await info(request, dependencies);
    const probe = await cssProbe(pathname, env);
    if (probe) return probe;
    return errorResponse("not_found", 404);
  } catch {
    return errorResponse("internal_error", 500);
  }
}
