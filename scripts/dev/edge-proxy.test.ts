import { describe, expect, it, vi } from "vitest";
import {
  createEdgeProxyErrorHandler,
  EDGE_UNAVAILABLE_HINT,
  type EdgeProxyResponse,
} from "./edge-proxy.ts";

/** A fake response recording what was written. */
function fakeResponse(headersSent = false) {
  const written: { status?: number; headers?: Record<string, string>; body?: string } = {};
  const response: EdgeProxyResponse = {
    headersSent,
    writeHead: (status, headers) => {
      written.status = status;
      written.headers = headers;
      return response;
    },
    end: (body) => {
      written.body = body;
    },
  };
  return { response, written };
}

const REFUSED = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8787"), {
  code: "ECONNREFUSED",
});

describe("createEdgeProxyErrorHandler", () => {
  it("answers a clean, uncached 503 JSON error instead of an empty 502", () => {
    const { response, written } = fakeResponse();

    createEdgeProxyErrorHandler(() => {})(REFUSED, {}, response);

    expect(written).toEqual({
      status: 503,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
      body: '{"error":"edge_unavailable"}',
    });
  });

  it("never leaks the connection error into the answer", () => {
    const { response, written } = fakeResponse();

    createEdgeProxyErrorHandler(() => {})(REFUSED, {}, response);

    expect(written.body).not.toMatch(/ECONNREFUSED|8787|127\.0\.0\.1/);
  });

  it("prints the hint to start the worker once per run", () => {
    const warn = vi.fn();
    const handle = createEdgeProxyErrorHandler(warn);

    handle(REFUSED, {}, fakeResponse().response);
    handle(REFUSED, {}, fakeResponse().response);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(EDGE_UNAVAILABLE_HINT);
    expect(EDGE_UNAVAILABLE_HINT).toContain("npm run dev");
  });

  it("leaves a response alone that already started", () => {
    const { response, written } = fakeResponse(true);

    createEdgeProxyErrorHandler(() => {})(REFUSED, {}, response);

    expect(written).toEqual({});
  });

  it.each([
    ["a WebSocket socket", { destroy: () => {} }],
    ["nothing", undefined],
  ])("ignores %s", (_, response) => {
    expect(() => createEdgeProxyErrorHandler(() => {})(REFUSED, {}, response)).not.toThrow();
  });
});
