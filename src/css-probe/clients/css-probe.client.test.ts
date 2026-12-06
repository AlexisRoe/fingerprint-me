import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type CssProbeEnvironment,
  createCssProbeLoader,
  runCssProbe,
} from "@/css-probe/clients/css-probe.client";
import { CSS_PROBE_AWAITED_MEDIA_TESTS } from "@/css-probe/constants/css-probe.constants";
import { CSS_FEATURE_TESTS } from "@/shared/constants/css-probe-catalogue.constants";

const PROBE_SESSION = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";

/** What the fake stylesheet does once added: load, fail, or nothing at all. */
type StylesheetOutcome = "load" | "error" | "hang";

/** Options of {@link environment}. */
interface FakeOptions {
  /** What happens to the stylesheet. */
  stylesheet?: StylesheetOutcome;
  /** Answer of the result request. */
  result?: () => Promise<Response>;
  /** Token the fake crypto hands out. */
  token?: string;
  /** Whether every feature test has a finished hit request. */
  allHitsLoaded?: boolean;
  /** Milliseconds after which the media hits have finished too; at once by default. */
  mediaHitsAfterMs?: number;
}

/** A probe environment on the jsdom document, with faked stylesheet loading, timing and fetch. */
function environment(options: FakeOptions = {}) {
  const token = options.token ?? PROBE_SESSION;
  const observer = new MutationObserver(() => {
    const link = document.head.querySelector("link[rel=stylesheet]");
    if (!link || options.stylesheet === "hang") return;
    link.dispatchEvent(new Event(options.stylesheet === "error" ? "error" : "load"));
  });
  observer.observe(document.head, { childList: true });
  observers.push(observer);
  const hit = (test: string, value: string) => ({
    name: `http://localhost/api/css/${token}/hit/${test}/${value}`,
  });
  const features =
    (options.allHitsLoaded ?? true) ? CSS_FEATURE_TESTS.map((test) => hit(test.id, "yes")) : [];
  const media =
    (options.allHitsLoaded ?? true)
      ? CSS_PROBE_AWAITED_MEDIA_TESTS.map((test) => hit(test, "x"))
      : [];
  const start = Date.now();
  const entries = () =>
    Date.now() - start >= (options.mediaHitsAfterMs ?? 0) ? [...features, ...media] : features;
  const fetchFunction = vi.fn(
    options.result ??
      (async () => Response.json({ hits: { grid: ["yes"], "color-scheme": ["dark"] } })),
  );
  const fake: CssProbeEnvironment = {
    document,
    crypto: { randomUUID: () => token as `${string}-${string}-${string}-${string}-${string}` },
    performance: { getEntriesByType: () => entries() as unknown as PerformanceEntryList },
    fetchFunction,
  };
  return { fake, fetchFunction };
}

const FAST = { timeoutMs: 400, settleMs: 0 };

/** Observers of the current test, disconnected after it so they cannot answer for the next one. */
const observers: MutationObserver[] = [];

afterEach(() => {
  for (const observer of observers.splice(0)) observer.disconnect();
  document.head.replaceChildren();
  document.body.replaceChildren();
});

describe("runCssProbe", () => {
  it("returns the validated hits the server recorded for this session", async () => {
    const { fake, fetchFunction } = environment();

    await expect(runCssProbe(fake, FAST)).resolves.toEqual({
      grid: ["yes"],
      "color-scheme": ["dark"],
    });
    expect(fetchFunction).toHaveBeenCalledWith(
      `/api/css/${PROBE_SESSION}/result`,
      expect.objectContaining({ method: "GET", credentials: "omit", cache: "no-store" }),
    );
  });

  it("loads this session's probe stylesheet and adds one hidden element per possible hit", async () => {
    const { fake } = environment();
    const seen: string[] = [];
    const observer = new MutationObserver(() => {
      const probe = document.querySelector(".fpm-css-probe");
      const link = document.head.querySelector("link");
      if (probe && link) {
        seen.push(probe.getAttribute("aria-hidden") ?? "", link.getAttribute("href") ?? "");
        seen.push(String(probe.querySelectorAll(".fpm-css-probe__grid--yes").length));
      }
    });
    observer.observe(document.head, { childList: true });
    observers.push(observer);

    await runCssProbe(fake, FAST);

    expect(seen.slice(0, 3)).toEqual(["true", `/api/css/${PROBE_SESSION}/probe.css`, "1"]);
  });

  it("forces a layout of the probe once the stylesheet loaded, so a busy page starts the hits", async () => {
    const { fake } = environment();
    const layout = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");

    await runCssProbe(fake, FAST);

    expect(
      layout.mock.contexts.some(
        (element) => (element as HTMLElement).className === "fpm-css-probe",
      ),
    ).toBe(true);
  });

  it("removes the probe elements and the stylesheet afterwards", async () => {
    const { fake } = environment();

    await runCssProbe(fake, FAST);

    expect(document.querySelector(".fpm-css-probe")).toBeNull();
    expect(document.querySelector("link")).toBeNull();
  });

  it.each([
    ["the stylesheet fails to load", { stylesheet: "error" as const }],
    ["the stylesheet never loads", { stylesheet: "hang" as const }],
    ["the result request fails", { result: async () => Promise.reject(new TypeError("offline")) }],
    ["the server answers an error", { result: async () => new Response("{}", { status: 500 }) }],
    ["the answer is not JSON", { result: async () => new Response("<html>") }],
    [
      "the answer holds unknown hits",
      { result: async () => Response.json({ hits: { evil: ["x"] } }) },
    ],
    ["the token is not a UUID v4", { token: "../../etc" }],
  ])("returns null and cleans up when %s", async (_, options: FakeOptions) => {
    const { fake } = environment(options);

    await expect(runCssProbe(fake, FAST)).resolves.toBeNull();
    expect(document.querySelector(".fpm-css-probe")).toBeNull();
    expect(document.querySelector("link")).toBeNull();
  });

  it("waits for the media answers too, which a slow page fetches after the feature answers", async () => {
    const { fake, fetchFunction } = environment({ mediaHitsAfterMs: 200 });
    const start = Date.now();
    let askedAfter = -1;
    fetchFunction.mockImplementation(async () => {
      askedAfter = Date.now() - start;
      return Response.json({ hits: { "color-scheme": ["dark"] } });
    });

    await expect(runCssProbe(fake, { timeoutMs: 1000, settleMs: 0 })).resolves.toEqual({
      "color-scheme": ["dark"],
    });
    expect(askedAfter).toBeGreaterThanOrEqual(200);
  });

  it("still asks for the result when not every hit was seen before the deadline", async () => {
    const { fake, fetchFunction } = environment({ allHitsLoaded: false });

    await runCssProbe(fake, { timeoutMs: 120, settleMs: 0 });

    expect(fetchFunction).toHaveBeenCalledTimes(1);
  });

  it("gives the result request its own time even when a busy page used up the probe's deadline", async () => {
    const result = async () => Response.json({ hits: { grid: ["yes"] } });
    const { fake } = environment({ allHitsLoaded: false });
    fake.fetchFunction = async (_input, init) => {
      await new Promise((resolve) => setTimeout(resolve, 30));
      if (init.signal?.aborted) throw new DOMException("aborted", "AbortError");
      return result();
    };

    await expect(runCssProbe(fake, { timeoutMs: 60, settleMs: 0 })).resolves.toEqual({
      grid: ["yes"],
    });
  });
});

describe("createCssProbeLoader", () => {
  it("runs the probe once per reading, however many signals ask", async () => {
    const { fake, fetchFunction } = environment();
    const load = createCssProbeLoader(fake, FAST);

    const [first, second] = await Promise.all([load(), load()]);

    expect(first).toBe(second);
    expect(fetchFunction).toHaveBeenCalledTimes(1);
  });
});
