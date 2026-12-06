import { routeRequest } from "@edge/app/router";
import type { Env } from "@edge/app/types/env.types";
import {
  createProbeSession,
  type ProbeSession,
  recordHit,
  takeHits,
} from "@edge/css-probe/services/probe-session.service";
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

/**
 * Bindings whose static assets answer every request with "asset" and whose CSS probe namespace keeps
 * one in-memory session per token, like the real Durable Objects.
 */
function fakeEnv(): Env {
  const sessions = new Map<string, ProbeSession>();
  const sessionFor = (name: string) => {
    const session = sessions.get(name) ?? createProbeSession(Date.now());
    sessions.set(name, session);
    return session;
  };
  const namespace = {
    idFromName: (name: string) => name,
    get: (name: string) => ({
      recordHit: async (test: string, value: string) =>
        recordHit(sessionFor(name), test, value, Date.now()),
      takeHits: async () => takeHits(sessionFor(name), Date.now()),
    }),
  };
  return {
    ASSETS: { fetch: vi.fn(async () => new Response("asset")) } as unknown as Fetcher,
    CSS_PROBE: namespace as unknown as Env["CSS_PROBE"],
  };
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
    expect(body.ip).toEqual({
      address: "192.0.2.10",
      version: 4,
      prefix64: null,
      reverseDns: "host.example.net",
    });
    expect(body.location.city).toBe("Berlin");
    expect(body.network.colo).toBe("FRA");
  });

  it("tells the browser how long the worker took, so the page can subtract it from its timing", async () => {
    vi.spyOn(Date, "now").mockReturnValueOnce(1000).mockReturnValueOnce(1042);

    const response = await routeRequest(edgeRequest("/api/info"), fakeEnv(), {
      fetchFunction: resolver("host.example.net"),
    });

    expect(response.headers.get("server-timing")).toBe("edge;dur=42");
  });

  it("never reports a negative worker time", async () => {
    vi.spyOn(Date, "now").mockReturnValueOnce(1000).mockReturnValueOnce(990);

    const response = await routeRequest(edgeRequest("/api/info"), fakeEnv(), {
      fetchFunction: resolver("host.example.net"),
    });

    expect(response.headers.get("server-timing")).toBe("edge;dur=0");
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

describe("routeRequest: CSS probe", () => {
  const PROBE_SESSION = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";

  it("serves the probe stylesheet for a valid token, never cached", async () => {
    const response = await routeRequest(
      edgeRequest(`/api/css/${PROBE_SESSION}/probe.css`),
      fakeEnv(),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/css; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await response.text()).toContain(`/api/css/${PROBE_SESSION}/hit/grid/yes`);
  });

  it("records hits and returns them once", async () => {
    const env = fakeEnv();

    const hit = await routeRequest(
      edgeRequest(`/api/css/${PROBE_SESSION}/hit/color-scheme/dark`),
      env,
    );
    await routeRequest(edgeRequest(`/api/css/${PROBE_SESSION}/hit/grid/yes`), env);
    const first = await routeRequest(edgeRequest(`/api/css/${PROBE_SESSION}/result`), env);
    const second = await routeRequest(edgeRequest(`/api/css/${PROBE_SESSION}/result`), env);

    expect(hit.status).toBe(204);
    expect(hit.headers.get("cache-control")).toBe("no-store");
    expect(first.headers.get("cache-control")).toBe("no-store");
    expect(await first.json()).toEqual({ hits: { "color-scheme": ["dark"], grid: ["yes"] } });
    expect(await second.json()).toEqual({ hits: {} });
  });

  it("keeps sessions apart", async () => {
    const env = fakeEnv();
    const other = "0a1b2c3d-4e5f-4a6b-9c8d-7e6f5a4b3c2d";

    await routeRequest(edgeRequest(`/api/css/${PROBE_SESSION}/hit/grid/yes`), env);
    const result = await routeRequest(edgeRequest(`/api/css/${other}/result`), env);

    expect(await result.json()).toEqual({ hits: {} });
  });

  it.each([
    ["an invalid token", "/api/css/not-a-token/probe.css"],
    ["an uppercase token", `/api/css/${PROBE_SESSION.toUpperCase()}/result`],
    ["an unknown test", `/api/css/${PROBE_SESSION}/hit/evil/yes`],
    ["an unknown value", `/api/css/${PROBE_SESSION}/hit/grid/maybe`],
    ["an encoded path traversal", `/api/css/${PROBE_SESSION}/hit/grid/%2e%2e%2fresult`],
    ["an unknown sub-path", `/api/css/${PROBE_SESSION}/other`],
    ["a missing value", `/api/css/${PROBE_SESSION}/hit/grid`],
  ])("answers 404 without internals for %s", async (_, path) => {
    const response = await routeRequest(edgeRequest(path), fakeEnv());

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "not_found" });
  });

  it("accepts GET only", async () => {
    const response = await routeRequest(
      edgeRequest(`/api/css/${PROBE_SESSION}/hit/grid/yes`, { method: "POST" }),
      fakeEnv(),
    );

    expect(response.status).toBe(405);
  });
});
