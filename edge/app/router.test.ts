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
 * Bindings whose static assets answer every request with "asset", whose CSS probe namespace keeps
 * one in-memory session per token, like the real Durable Objects, and whose rate limiter allows
 * every request unless `limited` is set.
 */
function fakeEnv(limited = false): Env {
  const sessions = new Map<string, ProbeSession>();
  const sessionFor = (name: string) => {
    const session = sessions.get(name) ?? createProbeSession(Date.now());
    sessions.set(name, session);
    return session;
  };
  const namespace = {
    idFromName: (name: string) => name,
    get: vi.fn((name: string) => ({
      recordHit: async (test: string, value: string) =>
        recordHit(sessionFor(name), test, value, Date.now()),
      takeHits: async () => takeHits(sessionFor(name), Date.now()),
    })),
  };
  return {
    ASSETS: { fetch: vi.fn(async () => new Response("asset")) } as unknown as Fetcher,
    CSS_PROBE: namespace as unknown as Env["CSS_PROBE"],
    API_LIMITER: { limit: vi.fn(async () => ({ success: !limited })) },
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

describe("routeRequest: fetch-metadata gate", () => {
  it.each([
    ["the page's own requests", { "sec-fetch-site": "same-origin" }],
    ["requests the user started", { "sec-fetch-site": "none" }],
    ["clients without fetch metadata", {}],
  ])("lets %s through", async (_, headers) => {
    const response = await routeRequest(edgeRequest("/api/info", { headers }), fakeEnv(), {
      fetchFunction: resolver("h.example"),
    });

    expect(response.status).toBe(200);
  });

  it.each([
    ["another site", "cross-site"],
    ["a sibling subdomain", "same-site"],
    ["an empty value", ""],
    ["an unknown value", "garbage"],
    ["an injection payload", "<script>alert(1)</script>"],
  ])("refuses requests from %s with 403, before any lookup or rate count", async (_, value) => {
    const env = fakeEnv();
    const fetchFunction = resolver("h.example");

    const response = await routeRequest(
      edgeRequest("/api/info", { headers: { "sec-fetch-site": value } }),
      env,
      { fetchFunction },
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden" });
    expect(fetchFunction).not.toHaveBeenCalled();
    expect(env.API_LIMITER.limit).not.toHaveBeenCalled();
  });

  it("refuses cross-site CSS probe hits without touching a Durable Object", async () => {
    const env = fakeEnv();

    const response = await routeRequest(
      edgeRequest("/api/css/3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b/hit/grid/yes", {
        headers: { "sec-fetch-site": "cross-site" },
      }),
      env,
    );

    expect(response.status).toBe(403);
    expect(env.CSS_PROBE.get).not.toHaveBeenCalled();
  });

  it("checks the method first, so a cross-site POST still gets 405", async () => {
    const response = await routeRequest(
      edgeRequest("/api/info", { method: "POST", headers: { "sec-fetch-site": "cross-site" } }),
      fakeEnv(),
    );

    expect(response.status).toBe(405);
  });
});

describe("routeRequest: rate limit", () => {
  const PROBE_HIT = "/api/css/3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b/hit/grid/yes";

  it("counts every API request against the visitor's IP", async () => {
    const env = fakeEnv();

    await routeRequest(edgeRequest("/api/info"), env, { fetchFunction: resolver("h.example") });

    expect(env.API_LIMITER.limit).toHaveBeenCalledExactlyOnceWith({ key: "192.0.2.10" });
  });

  it("counts requests without a connecting IP in one shared bucket instead of skipping them", async () => {
    const env = fakeEnv();
    const request = edgeRequest("/api/info");
    request.headers.delete("cf-connecting-ip");

    await routeRequest(request, env, { fetchFunction: resolver("h.example") });

    expect(env.API_LIMITER.limit).toHaveBeenCalledExactlyOnceWith({ key: "unknown" });
  });

  it("answers 429 with Retry-After over the limit, before any reverse lookup", async () => {
    const fetchFunction = resolver("h.example");

    const response = await routeRequest(edgeRequest("/api/info"), fakeEnv(true), { fetchFunction });

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
    expect(await response.json()).toEqual({ error: "too_many_requests" });
    expect(fetchFunction).not.toHaveBeenCalled();
  });

  it("answers 429 over the limit without creating a Durable Object for the token", async () => {
    const env = fakeEnv(true);

    const response = await routeRequest(edgeRequest(PROBE_HIT), env);

    expect(response.status).toBe(429);
    expect(env.CSS_PROBE.get).not.toHaveBeenCalled();
  });

  it("does not count requests outside the API (the static app)", async () => {
    const env = fakeEnv();

    await routeRequest(edgeRequest("/"), env);

    expect(env.API_LIMITER.limit).not.toHaveBeenCalled();
  });

  it("does not count refused methods", async () => {
    const env = fakeEnv();

    await routeRequest(edgeRequest("/api/info", { method: "POST" }), env);

    expect(env.API_LIMITER.limit).not.toHaveBeenCalled();
  });

  it("fails closed with a 500 when the limiter itself breaks", async () => {
    const env = fakeEnv();
    vi.mocked(env.API_LIMITER.limit).mockRejectedValueOnce(new Error("limiter down at /srv/x"));
    const fetchFunction = resolver("h.example");

    const response = await routeRequest(edgeRequest("/api/info"), env, { fetchFunction });

    expect(response.status).toBe(500);
    expect(await response.text()).toBe('{"error":"internal_error"}');
    expect(fetchFunction).not.toHaveBeenCalled();
  });
});

describe("routeRequest: security headers on every answer", () => {
  /** Requests that end in each error status, with the bindings that cause it. */
  const ERROR_CASES: ReadonlyArray<[number, () => [Request, Env]]> = [
    [
      403,
      () => [edgeRequest("/api/info", { headers: { "sec-fetch-site": "cross-site" } }), fakeEnv()],
    ],
    [404, () => [edgeRequest("/api/unknown"), fakeEnv()]],
    [405, () => [edgeRequest("/api/info", { method: "POST" }), fakeEnv()]],
    [429, () => [edgeRequest("/api/info"), fakeEnv(true)]],
    [
      500,
      () => {
        const env = fakeEnv();
        vi.mocked(env.API_LIMITER.limit).mockRejectedValueOnce(new Error("down"));
        return [edgeRequest("/api/info"), env];
      },
    ],
  ];

  it.each(ERROR_CASES)(
    "sends HSTS, no-store, nosniff, CSP and DENY framing with %i",
    async (status, setup) => {
      const [request, env] = setup();

      const response = await routeRequest(request, env);

      expect(response.status).toBe(status);
      expect(response.headers.get("strict-transport-security")).toBe(
        "max-age=63072000; includeSubDomains; preload",
      );
      expect(response.headers.get("x-frame-options")).toBe("DENY");
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("content-security-policy")).toBe(
        "default-src 'none'; frame-ancestors 'none'",
      );
      expect(response.headers.get("access-control-allow-origin")).toBeNull();
    },
  );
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
    expect(response.headers.get("strict-transport-security")).toContain("max-age=63072000");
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
    expect(hit.headers.get("strict-transport-security")).toContain("max-age=63072000");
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
