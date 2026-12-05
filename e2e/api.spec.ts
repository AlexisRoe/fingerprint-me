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

  test("still serves the app with its security headers and asks for client hints", async ({
    request,
  }) => {
    const response = await request.get("/");

    expect(response.status()).toBe(200);
    expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(response.headers()["accept-ch"]).toContain("Sec-CH-UA-Full-Version-List");
  });
});
