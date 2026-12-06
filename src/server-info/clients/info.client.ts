import { SERVER_INFO_TIMEOUT_MS } from "@/app/config/fingerprint.config";
import { INFO_ENDPOINT, MAX_INFO_BODY_LENGTH } from "@/server-info/constants/server-info.constants";
import { parseInfoResponse } from "@/server-info/schema/info.schema";
import type { InfoResponse } from "@/shared/types/api.types";

/** The `fetch` the client uses; tests pass a fake. */
export type FetchFunction = (input: string, init: RequestInit) => Promise<Response>;

/** Options of {@link fetchServerInfo}. */
export interface FetchServerInfoOptions {
  /** Defaults to the browser's `fetch`. */
  fetchFunction?: FetchFunction;
  /** Longest the request may take, in milliseconds; defaults to `SERVER_INFO_TIMEOUT_MS`. */
  timeoutMs?: number;
}

/**
 * Asks this site's edge worker what it sees about the page's request (`GET /api/info`). Same origin,
 * no cookies sent, never cached. Resolves to the validated answer, or `null` when the request fails,
 * times out, is not JSON, is larger than 256 KB or does not have the documented shape. Never rejects.
 *
 * @example
 * const info = await fetchServerInfo(); // InfoResponse | null
 */
export async function fetchServerInfo(
  options: FetchServerInfoOptions = {},
): Promise<InfoResponse | null> {
  const fetchFunction = options.fetchFunction ?? ((input, init) => fetch(input, init));

  try {
    const response = await fetchFunction(INFO_ENDPOINT, {
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? SERVER_INFO_TIMEOUT_MS),
    });

    if (!response.ok) return null;
    if (!response.headers.get("content-type")?.startsWith("application/json")) return null;

    const body = await response.text();
    if (body.length > MAX_INFO_BODY_LENGTH) return null;

    return parseInfoResponse(JSON.parse(body));
  } catch {
    return null;
  }
}

/**
 * A loader for one reading run: the first call asks the server, later calls share that answer, so
 * the four server signals cost one request. Create a new loader for every run ("Read again").
 *
 * @example
 * const context = { serverInfo: createServerInfoLoader() };
 */
export function createServerInfoLoader(
  options: FetchServerInfoOptions = {},
): () => Promise<InfoResponse | null> {
  let pending: Promise<InfoResponse | null> | null = null;

  return () => {
    pending ??= fetchServerInfo(options);

    return pending;
  };
}
