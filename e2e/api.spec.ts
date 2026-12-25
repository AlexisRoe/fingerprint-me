import { expect, test } from "@playwright/test";

test.describe("the edge API, served by the local Cloudflare Worker", () => {
  test("echoes what the server sees about the request, without storing or caching it", async ({
    request,
  }) => {
    const response = await request.get("/api/info", {
      headers: { "x-e2e-probe": "hello", cookie: "session=secret" },
    });

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(response.headers()["access-control-allow-origin"]).toBeUndefined();
    const body = await response.json();
    expect(Object.keys(body).sort()).toEqual([
      "botManagement",
      "clientHints",
      "connection",
      "headers",
      "ip",
      "location",
      "network",
    ]);
    expect(body.headers).toContainEqual(["x-e2e-probe", "hello"]);
    expect(JSON.stringify(body)).not.toContain("secret");
  });

  test("forces HTTPS and forbids framing, with the same HSTS policy as the static app", async ({
    request,
  }) => {
    const api = await request.get("/api/info");
    const app = await request.get("/");

    expect(api.headers()["strict-transport-security"]).toContain("max-age=");
    expect(api.headers()["strict-transport-security"]).toBe(
      app.headers()["strict-transport-security"],
    );
    expect(api.headers()["x-frame-options"]).toBe("DENY");
  });

  test("refuses calls another website made the browser send", async ({ request }) => {
    const response = await request.get("/api/info", {
      headers: { "sec-fetch-site": "cross-site" },
    });

    expect(response.status()).toBe(403);
    expect(response.headers()["strict-transport-security"]).toContain("max-age=");
    expect(await response.json()).toEqual({ error: "forbidden" });
  });

  test("lets a real page load through the gate with only two API requests per reading (#37)", async ({
    page,
  }) => {
    const apiPaths: string[] = [];
    const apiStatuses: number[] = [];
    const hitStatuses: number[] = [];
    page.on("response", (response) => {
      const { pathname } = new URL(response.url());
      if (pathname.startsWith("/api/")) {
        apiPaths.push(pathname);
        apiStatuses.push(response.status());
      }
      if (pathname === "/css-probe/hit.gif") hitStatuses.push(response.status());
    });

    await page.goto("/");
    await expect(page.getByTestId("browser-id")).toHaveText(/^[0-9a-f]{4} /, {
      timeout: 15_000,
    });
    await page.waitForLoadState("networkidle");

    expect(apiPaths.toSorted()).toEqual([
      expect.stringMatching(/^\/api\/css\/[0-9a-f-]{36}\/probe\.css$/),
      "/api/info",
    ]);
    expect(apiStatuses).toEqual([200, 200]);
    expect(hitStatuses.length).toBeGreaterThan(40);
    expect(hitStatuses.every((status) => status === 200)).toBe(true);
  });

  test("serves the probe hit file statically, never cached, with the app's security headers", async ({
    request,
  }) => {
    const response = await request.get(
      "/css-probe/hit.gif?t=3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b&test=grid&value=yes",
    );
    const headers = response.headers();

    expect(response.status()).toBe(200);
    expect(headers["content-type"]).toBe("image/gif");
    expect(headers["cache-control"]).toBe("no-store");
    expect(headers["cross-origin-resource-policy"]).toBe("same-origin");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["content-security-policy"]).toContain("default-src 'none'");
    expect((await response.body()).subarray(0, 6).toString("latin1")).toBe("GIF89a");
  });

  for (const [name, path] of [
    ["hit", "/api/css/3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b/hit/grid/yes"],
    ["result", "/api/css/3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b/result"],
  ] as const) {
    test(`no longer answers the removed probe ${name} route`, async ({ request }) => {
      const response = await request.get(path);

      expect(response.status()).toBe(404);
    });
  }

  test("refuses anything but GET", async ({ request }) => {
    const response = await request.post("/api/info", { data: { evil: true } });

    expect(response.status()).toBe(405);
    expect(response.headers().allow).toBe("GET");
    expect(await response.json()).toEqual({ error: "method_not_allowed" });
  });

  test("answers unknown API paths with 404 instead of the app", async ({ request }) => {
    const response = await request.get("/api/does-not-exist");

    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ error: "not_found" });
  });

  test("lets browsers ask again for build files, existing or missing, instead of keeping them", async ({
    request,
  }) => {
    const page = await (await request.get("/")).text();
    const script = /\/assets\/index-[\w-]+\.js/.exec(page)?.[0] ?? "";
    const existing = await request.get(script);
    const missing = await request.get("/assets/index-missing0.js");

    expect(existing.headers()["content-type"]).toContain("javascript");
    expect(missing.headers()["content-type"]).toContain("text/html");
    for (const response of [existing, missing]) {
      expect(response.headers()["cache-control"]).toBe("public, max-age=0, must-revalidate");
    }

    const again = await request.get(script, {
      headers: { "if-none-match": existing.headers().etag ?? "" },
    });
    expect(again.status()).toBe(304);
  });

  test("still serves the app with its security headers and asks for client hints", async ({
    request,
  }) => {
    const response = await request.get("/");

    expect(response.status()).toBe(200);
    expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(response.headers()["accept-ch"]).toContain("Sec-CH-UA-Full-Version-List");
    expect(response.headers()["x-frame-options"]).toBe("DENY");
    expect(response.headers()["origin-agent-cluster"]).toBe("?1");
    expect(response.headers()["x-permitted-cross-domain-policies"]).toBe("none");
    expect(response.headers()["permissions-policy"]?.split(", ")).toHaveLength(45);
  });
});
