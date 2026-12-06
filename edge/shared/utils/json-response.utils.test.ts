import { jsonResponse } from "@edge/shared/utils/json-response.utils";
import { describe, expect, it } from "vitest";

describe("jsonResponse", () => {
  it("serialises the body as JSON with status 200 by default", async () => {
    const response = jsonResponse({ ok: true });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it("is never cached, sniffed, framed or shared with other origins", () => {
    const headers = jsonResponse({}).headers;

    expect(headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(headers.get("cache-control")).toBe("no-store");
    expect(headers.get("x-content-type-options")).toBe("nosniff");
    expect(headers.get("content-security-policy")).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
    expect(headers.get("referrer-policy")).toBe("no-referrer");
    expect(headers.get("cross-origin-resource-policy")).toBe("same-origin");
    expect(headers.get("access-control-allow-origin")).toBeNull();
  });

  it("forces HTTPS and forbids framing, also in browsers that ignore CSP frame-ancestors", () => {
    const headers = jsonResponse({}).headers;

    expect(headers.get("strict-transport-security")).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
    expect(headers.get("x-frame-options")).toBe("DENY");
  });

  it("adds extra headers and a custom status", () => {
    const response = jsonResponse({ error: "method_not_allowed" }, 405, { allow: "GET" });

    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET");
  });
});
