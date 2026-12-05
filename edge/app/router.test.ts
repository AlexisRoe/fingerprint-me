import { routeRequest } from "@edge/app/router";
import type { Env } from "@edge/app/types/env.types";
import { CF_GERMAN_HOME_LINE } from "@edge/info/fixtures/cf.fixtures";
import { describe, expect, it, vi } from "vitest";
import type { InfoResponse } from "@/shared/types/api.types";

const ORIGIN = "https://fingerprint-me.mnrv.cc";

/** A request as Cloudflare hands it to the worker, `cf` object included (`null`: no `cf` at all). */
function edgeRequest(path: string, init: RequestInit = {}, cf: unknown = CF_GERMAN_HOME_LINE) {
  const request = new Request(`${ORIGIN}${path}`, {
    ...init,
    headers: { "cf-connecting-ip": "192.0.2.10", ...init.headers },
  });
  Object.defineProperty(request, "cf", { value: cf ?? undefined });
  return request;
}

/** Bindings whose static assets answer every request with "asset". */
function fakeEnv(): Env {
  return { ASSETS: { fetch: vi.fn(async () => new Response("asset")) } as unknown as Fetcher };
}

/** A DoH resolver answering every lookup with `hostname`. */
function resolver(hostname: string) {
  return vi.fn(async (_request: Request) =>
    Response.json({ Status: 0, Answer: [{ type: 12, data: `${hostname}.` }] }),
  );
}

describe("routeRequest", () => {
  it("answers GET /api/info with what the edge sees, including reverse DNS", async () => {
    const fetchFunction = resolver("host.example.net");

    const response = await routeRequest(edgeRequest("/api/info"), fakeEnv(), { fetchFunction });

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = (await response.json()) as InfoResponse;
    expect(body.ip).toEqual({ address: "192.0.2.10", version: 4, reverseDns: "host.example.net" });
    expect(body.location.city).toBe("Berlin");
    expect(body.network.colo).toBe("FRA");
  });

  it("looks up the reverse DNS name of the visitor's own IP only", async () => {
    const fetchFunction = resolver("host.example.net");

    await routeRequest(edgeRequest("/api/info?name=evil.example"), fakeEnv(), { fetchFunction });

    const lookup = new URL(fetchFunction.mock.calls[0]?.[0]?.url ?? "");
    expect(lookup.searchParams.get("name")).toBe("10.2.0.192.in-addr.arpa");
  });

  it("skips the reverse lookup when the connecting IP is missing or invalid", async () => {
    const fetchFunction = resolver("host.example.net");
    const request = edgeRequest("/api/info", { headers: { "cf-connecting-ip": "not-an-ip" } });

    const response = await routeRequest(request, fakeEnv(), { fetchFunction });

    expect(fetchFunction).not.toHaveBeenCalled();
    expect(((await response.json()) as InfoResponse).ip.reverseDns).toBeNull();
  });

  it("still answers when the reverse lookup fails", async () => {
    const fetchFunction = vi.fn(async (_request: Request): Promise<Response> => {
      throw new TypeError("network down");
    });

    const response = await routeRequest(edgeRequest("/api/info"), fakeEnv(), { fetchFunction });

    expect(response.status).toBe(200);
    expect(((await response.json()) as InfoResponse).ip.reverseDns).toBeNull();
  });

  it.each(["POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"])(
    "refuses %s on the API with 405 and names the allowed method",
    async (method) => {
      const response = await routeRequest(edgeRequest("/api/info", { method }), fakeEnv());

      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("GET");
      if (method !== "HEAD") {
        await expect(response.json()).resolves.toEqual({ error: "method_not_allowed" });
      }
    },
  );

  it.each([
    ["an unknown API path", "/api/unknown"],
    ["the API root", "/api/"],
    ["a path traversal attempt", "/api/../api/info%2f..%2fsecret"],
    ["a sub path of info", "/api/info/extra"],
  ])("answers %s with 404 and no internals", async (_, path) => {
    const response = await routeRequest(edgeRequest(path), fakeEnv());

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "not_found" });
  });

  it("hands requests outside the API to the static app", async () => {
    const env = fakeEnv();

    const response = await routeRequest(edgeRequest("/"), env);

    expect(await response.text()).toBe("asset");
    expect(env.ASSETS.fetch).toHaveBeenCalledOnce();
  });

  it("fails closed with a 500 that reveals nothing when something unexpected breaks", async () => {
    const request = edgeRequest("/api/info");
    Object.defineProperty(request, "headers", {
      get() {
        throw new Error("secret internal detail at /srv/worker.js:42");
      },
    });

    const response = await routeRequest(request, fakeEnv());

    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).toBe('{"error":"internal_error"}');
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("works without a cf object, as in local development", async () => {
    const request = edgeRequest("/api/info", {}, null);

    const response = await routeRequest(request, fakeEnv(), {
      fetchFunction: resolver("h.example"),
    });

    expect(response.status).toBe(200);
    expect(((await response.json()) as InfoResponse).location.country).toBeNull();
  });
});
