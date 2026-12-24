/** Status of the dev server's answer when the local worker is not running. */
export const EDGE_UNAVAILABLE_STATUS = 503;

/** Body of that answer, in the shape of the API's error responses (`ApiErrorResponse`). */
export const EDGE_UNAVAILABLE_BODY = JSON.stringify({ error: "edge_unavailable" });

/** Printed once in the terminal when `/api` is requested without the worker. */
export const EDGE_UNAVAILABLE_HINT =
  "[minerva-fingerprint-me] /api needs the local worker: run `npm run dev` (interface and worker) " +
  "or `npm run dev:edge` in a second terminal.";

/** The part of Node's `ServerResponse` the handler writes to. */
export interface EdgeProxyResponse {
  /** Whether a status line was already sent (then nothing more is written). */
  headersSent: boolean;
  /** Sends the status line and headers. */
  writeHead: (status: number, headers: Record<string, string>) => EdgeProxyResponse;
  /** Sends the body and finishes the response. */
  end: (body: string) => unknown;
}

/**
 * Handles the dev proxy's `error` event (the worker on port 8787 is not running): answers the
 * request with a clean `503 {"error":"edge_unavailable"}` that is never cached, instead of Vite's
 * empty 502, and prints a hint to start the worker once per dev-server run. Ignores responses that
 * already started and WebSocket sockets (no `writeHead`). Register it in the proxy's `configure`
 * hook, so it runs before Vite's own handler.
 *
 * @param warn Where the hint goes; `console.warn` by default.
 * @example
 * proxy: { "/api": { target, configure: (proxy) => proxy.on("error", createEdgeProxyErrorHandler()) } }
 */
export function createEdgeProxyErrorHandler(
  warn: (message: string) => void = console.warn,
): (error: Error, request: unknown, response: unknown) => void {
  let warned = false;
  return (_error, _request, response) => {
    if (!warned) {
      warned = true;
      warn(EDGE_UNAVAILABLE_HINT);
    }
    if (typeof response !== "object" || response === null || !("writeHead" in response)) return;
    const target = response as EdgeProxyResponse;
    if (target.headersSent) return;
    target
      .writeHead(EDGE_UNAVAILABLE_STATUS, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      })
      .end(EDGE_UNAVAILABLE_BODY);
  };
}
