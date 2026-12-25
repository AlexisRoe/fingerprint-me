import { describe, expect, it } from "vitest";
import {
  CONTENT_SECURITY_POLICY_DIRECTIVES,
  PRODUCTION_DOMAIN,
} from "@/app/config/deployment.config";
import headersFile from "../../../public/_headers?raw";
import wranglerFile from "../../../wrangler.jsonc?raw";

/** A `ratelimits` binding in `wrangler.jsonc`. */
interface RateLimitBinding {
  /** Binding name the worker reads from its `Env`. */
  name: string;
  /** Account-wide unique identifier of the counter namespace. */
  namespace_id: string;
  /** Allowed requests per key within the period (seconds, 10 or 60). */
  simple: { limit: number; period: number };
}

/** The `env.local` section: the configuration `wrangler dev --env local` runs with. */
interface LocalEnvironment {
  /** Routes of the local environment; must stay empty. */
  routes: unknown[];
  /** Durable Object bindings; not inherited from the top level. */
  durable_objects: unknown;
  /** Rate-limit bindings; not inherited from the top level. */
  ratelimits: RateLimitBinding[];
}

/** Parses Cloudflare's `_headers` format into path -> header name -> value. */
function parseHeaders(text: string): Map<string, Map<string, string>> {
  const rules = new Map<string, Map<string, string>>();
  let current: Map<string, string> | undefined;
  for (const line of text.split("\n")) {
    if (line.trim() === "" || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) {
      current = new Map();
      rules.set(line.trim(), current);
      continue;
    }
    const separator = line.indexOf(":");
    current?.set(line.slice(0, separator).trim().toLowerCase(), line.slice(separator + 1).trim());
  }
  return rules;
}

const headers = parseHeaders(headersFile);
const allPaths = headers.get("/*");
const wrangler = JSON.parse(wranglerFile) as {
  main: string;
  assets: {
    directory: string;
    binding: string;
    not_found_handling: string;
    run_worker_first: string[];
  };
  routes: { pattern: string; custom_domain: boolean }[];
  workers_dev: boolean;
  preview_urls: boolean;
  observability: { enabled: boolean };
  send_metrics: boolean;
  durable_objects: unknown;
  migrations: unknown;
  ratelimits: RateLimitBinding[];
  env: { local: LocalEnvironment };
};

describe("Cloudflare deployment", () => {
  it("serves the built app from dist with the index page as fallback", () => {
    expect(wrangler.assets).toMatchObject({
      directory: "./dist",
      binding: "ASSETS",
      not_found_handling: "single-page-application",
    });
  });

  it("runs the worker only for API calls; every other path is a static asset", () => {
    expect(wrangler.main).toBe("edge/app/main.ts");
    expect(wrangler.assets.run_worker_first).toEqual(["/api/*"]);
  });

  it("binds no Durable Object and deletes the former CSS probe sessions (ADR 0011)", () => {
    expect(wrangler.durable_objects).toBeUndefined();
    expect(wrangler.env.local.durable_objects).toBeUndefined();
    expect(wrangler.migrations).toEqual([
      { tag: "v1", new_sqlite_classes: ["CssProbeSession"] },
      { tag: "v2", deleted_classes: ["CssProbeSession"] },
    ]);
  });

  it("limits each IP to 300 API requests per minute in production (ADR 0009)", () => {
    expect(wrangler.ratelimits).toEqual([
      { name: "API_LIMITER", namespace_id: "1001", simple: { limit: 300, period: 60 } },
    ]);
  });

  it("raises the limit only for local runs, which can never take the custom domain", () => {
    const local = wrangler.env.local;

    expect(local.routes).toEqual([]);
    expect(local.ratelimits).toHaveLength(1);
    expect(local.ratelimits[0]).toMatchObject({ name: "API_LIMITER", simple: { period: 60 } });
    expect(local.ratelimits[0]?.simple.limit).toBeGreaterThan(
      wrangler.ratelimits[0]?.simple.limit ?? 0,
    );
  });

  it("keeps no logs of visitors' requests and sends no tooling telemetry", () => {
    expect(wrangler.observability).toEqual({ enabled: false });
    expect(wrangler.send_metrics).toBe(false);
  });

  it("asks Chromium browsers for the high-entropy client hints the server part shows", () => {
    expect(allPaths?.get("accept-ch")?.split(", ")).toEqual([
      "Sec-CH-UA-Full-Version-List",
      "Sec-CH-UA-Platform-Version",
      "Sec-CH-UA-Arch",
      "Sec-CH-UA-Bitness",
      "Sec-CH-UA-Model",
      "Sec-CH-UA-Form-Factors",
    ]);
  });

  it("is reachable only on its own custom domain", () => {
    expect(PRODUCTION_DOMAIN).toBe("fingerprint-me.mnrv.cc");
    expect(wrangler.routes).toEqual([{ pattern: PRODUCTION_DOMAIN, custom_domain: true }]);
    expect(wrangler.workers_dev).toBe(false);
    expect(wrangler.preview_urls).toBe(false);
  });

  it("sends the build's Content Security Policy as a header, plus the frame protection a meta tag cannot set", () => {
    const directives = allPaths?.get("content-security-policy")?.split("; ");
    expect(directives).toEqual([...CONTENT_SECURITY_POLICY_DIRECTIVES, "frame-ancestors 'none'"]);
  });

  it.each([
    ["strict-transport-security", "max-age=63072000; includeSubDomains; preload"],
    ["x-content-type-options", "nosniff"],
    ["referrer-policy", "no-referrer"],
    ["cross-origin-opener-policy", "same-origin"],
    ["cross-origin-resource-policy", "same-origin"],
    [
      "permissions-policy",
      "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()",
    ],
  ])("sends the security header %s on every path", (name, value) => {
    expect(allPaths?.get(name)).toBe(value);
  });

  it("revalidates the index page on every request so a new release is picked up at once", () => {
    expect(headers.get("/index.html")?.get("cache-control")).toBe("no-cache");
  });

  it("never caches the CSS probe's hit file, so every reading's hits really load (ADR 0011)", () => {
    expect(headers.get("/css-probe/*")?.get("cache-control")).toBe("no-store");
  });

  it("lets no path be kept without asking again, because a missing file answers with the index page", () => {
    const cacheRules = [...headers].flatMap(([path, rule]) => {
      const value = rule.get("cache-control");
      return value === undefined ? [] : [[path, value]];
    });

    expect(cacheRules).toEqual([
      ["/index.html", "no-cache"],
      ["/css-probe/*", "no-store"],
    ]);
  });
});
