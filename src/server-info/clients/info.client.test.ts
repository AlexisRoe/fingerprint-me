import { describe, expect, it, vi } from "vitest";
import {
  createServerInfoLoader,
  type FetchFunction,
  fetchServerInfo,
} from "@/server-info/clients/info.client";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";

/** A fetch that answers with `body` and the given status and content type. */
function answering(body: string, status = 200, contentType = "application/json; charset=utf-8") {
  return vi.fn<FetchFunction>(
    async () => new Response(body, { status, headers: { "content-type": contentType } }),
  );
}

describe("fetchServerInfo", () => {
  it("asks the same-origin endpoint without cookies or cache and returns the validated answer", async () => {
    const fetchFunction = answering(JSON.stringify(INFO_GERMAN_HOME_LINE));

    await expect(fetchServerInfo({ fetchFunction })).resolves.toEqual(INFO_GERMAN_HOME_LINE);
    const [url, init] = fetchFunction.mock.calls[0] ?? [];
    expect(url).toBe("/api/info");
    expect(init).toMatchObject({ method: "GET", credentials: "omit", cache: "no-store" });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ["a server error", answering('{"error":"internal_error"}', 500)],
    ["a not found page", answering("<!doctype html>", 404, "text/html")],
    ["HTML with status 200 (no worker in front)", answering("<!doctype html>", 200, "text/html")],
    ["malformed JSON", answering("{not json")],
    ["JSON of the wrong shape", answering('{"ip":"1.2.3.4"}')],
    ["an oversized body", answering(`"${"x".repeat(256 * 1024)}"`)],
    [
      "a network failure",
      vi.fn<FetchFunction>(async () => {
        throw new TypeError("Failed to fetch");
      }),
    ],
  ])("gives null for %s", async (_, fetchFunction) => {
    await expect(fetchServerInfo({ fetchFunction })).resolves.toBeNull();
  });

  it("gives null when the server is too slow", async () => {
    const fetchFunction = vi.fn<FetchFunction>(
      (_, init) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );

    await expect(fetchServerInfo({ fetchFunction, timeoutMs: 10 })).resolves.toBeNull();
  });
});

describe("createServerInfoLoader", () => {
  it("asks the server once per loader", async () => {
    const fetchFunction = answering(JSON.stringify(INFO_GERMAN_HOME_LINE));
    const load = createServerInfoLoader({ fetchFunction });

    const [first, second] = await Promise.all([load(), load()]);

    expect(first).toEqual(INFO_GERMAN_HOME_LINE);
    expect(second).toBe(first);
    expect(fetchFunction).toHaveBeenCalledOnce();
  });

  it("asks again with a new loader", async () => {
    const fetchFunction = answering(JSON.stringify(INFO_GERMAN_HOME_LINE));

    await createServerInfoLoader({ fetchFunction })();
    await createServerInfoLoader({ fetchFunction })();

    expect(fetchFunction).toHaveBeenCalledTimes(2);
  });
});
