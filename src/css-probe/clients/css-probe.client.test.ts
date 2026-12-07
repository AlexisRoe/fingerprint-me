import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type CssProbeEnvironment,
  createCssProbeLoader,
  runCssProbe,
} from "@/css-probe/clients/css-probe.client";
import { CSS_PROBE_AWAITED_MEDIA_TESTS } from "@/css-probe/constants/css-probe.constants";
import {
  CSS_FEATURE_TESTS,
  CSS_MEDIA_TESTS,
} from "@/shared/constants/css-probe-catalogue.constants";
import { buildCssProbeHitUrl } from "@/shared/utils/css-probe-catalogue.utils";

const PROBE_SESSION = "3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b";
const EARLIER_SESSION = "11111111-1111-4111-8111-111111111111";

/** What the fake stylesheet does once added: load, fail, or nothing at all. */
type StylesheetOutcome = "load" | "error" | "hang";

/** One fake Resource Timing entry, with the time (after the probe started) it appears at. */
interface FakeEntry {
  /** Absolute URL, as the browser lists it. */
  name: string;
  /** Milliseconds after the environment was made; at once by default. */
  afterMs?: number;
}

/** Options of {@link environment}. */
interface FakeOptions {
  /** What happens to the stylesheet. */
  stylesheet?: StylesheetOutcome;
  /** Token the fake crypto hands out. */
  token?: string;
  /** The entries in the browser's Resource Timing list; by default every awaited test answered. */
  entries?: FakeEntry[];
}

/** The origin of the jsdom page, which hit URLs must be on. */
const origin = () => new URL(document.baseURI).origin;

/** A loaded hit of `token` as the browser lists it. */
const hit = (test: string, value: string, token = PROBE_SESSION, afterMs = 0): FakeEntry => ({
  name: `${origin()}${buildCssProbeHitUrl(token, test, value)}`,
  afterMs,
});

/** One hit for every feature (`yes`) and the first value of every awaited media test. */
function allAwaitedHits(token = PROBE_SESSION, mediaAfterMs = 0): FakeEntry[] {
  return [
    ...CSS_FEATURE_TESTS.map((test) => hit(test.id, "yes", token)),
    ...CSS_PROBE_AWAITED_MEDIA_TESTS.map((id) => {
      const media = CSS_MEDIA_TESTS.find((test) => test.id === id);
      return hit(id, media?.values[0] ?? "", token, mediaAfterMs);
    }),
  ];
}

/** A probe environment on the jsdom document, with faked stylesheet loading and timing. */
function environment(options: FakeOptions = {}) {
  const token = options.token ?? PROBE_SESSION;
  const observer = new MutationObserver(() => {
    const link = document.head.querySelector("link[rel=stylesheet]");
    if (!link || options.stylesheet === "hang") return;
    link.dispatchEvent(new Event(options.stylesheet === "error" ? "error" : "load"));
  });
  observer.observe(document.head, { childList: true });
  observers.push(observer);
  const all = options.entries ?? (hasHitUrls(token) ? allAwaitedHits(token) : []);
  const start = Date.now();
  const getEntriesByType = vi.fn(() =>
    all
      .filter((entry) => Date.now() - start >= (entry.afterMs ?? 0))
      .map((entry) => ({ name: entry.name })),
  );
  const randomUUID = vi.fn(() => token as `${string}-${string}-${string}-${string}-${string}`);
  const fake: CssProbeEnvironment = {
    document,
    crypto: { randomUUID },
    performance: {
      getEntriesByType: getEntriesByType as unknown as Performance["getEntriesByType"],
    },
  };
  return { fake, randomUUID };
}

/** Whether hit URLs can be built for `token` (an invalid token gets no entries). */
function hasHitUrls(token: string): boolean {
  return token === PROBE_SESSION || token === EARLIER_SESSION;
}

const FAST = { timeoutMs: 400, settleMs: 0 };

/** Observers of the current test, disconnected after it so they cannot answer for the next one. */
const observers: MutationObserver[] = [];

afterEach(() => {
  for (const observer of observers.splice(0)) observer.disconnect();
  document.head.replaceChildren();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe("runCssProbe", () => {
  it("returns the hits the browser's CSS loaded in this reading, by test", async () => {
    const { fake } = environment({
      entries: [
        ...allAwaitedHits(),
        hit("grid", "no"),
        hit("color-gamut", "p3"),
        hit("contrast", "more"),
      ],
    });

    const hits = await runCssProbe(fake, FAST);

    expect(hits?.grid).toEqual(["yes", "no"]);
    expect(hits?.["color-gamut"]).toEqual(["srgb", "p3"]);
    expect(hits?.contrast).toEqual(["more"]);
    expect(Object.keys(hits ?? {})).toHaveLength(
      CSS_FEATURE_TESTS.length + CSS_PROBE_AWAITED_MEDIA_TESTS.length + 1,
    );
  });

  it("asks no server for the answer: the hits are read from the browser alone", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const { fake } = environment();

    await runCssProbe(fake, FAST);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("ignores hits of earlier readings, other files and anything outside the catalogue", async () => {
    const { fake } = environment({
      entries: [
        hit("grid", "yes"),
        hit("contents", "no", EARLIER_SESSION),
        { name: `${origin()}/css-probe/hit.gif?t=${PROBE_SESSION}&test=evil&value=yes` },
        { name: `${origin()}/css-probe/hit.gif?t=${PROBE_SESSION}&test=grid&value=%3Cscript%3E` },
        { name: `https://evil.example/css-probe/hit.gif?t=${PROBE_SESSION}&test=has&value=yes` },
        { name: `${origin()}/api/css/${PROBE_SESSION}/hit/has/yes` },
        { name: `${origin()}/api/info` },
        { name: "not a url" },
      ],
    });

    await expect(runCssProbe(fake, { timeoutMs: 120, settleMs: 0 })).resolves.toEqual({
      grid: ["yes"],
    });
  });

  it("counts a hit once even when the browser lists it twice", async () => {
    const { fake } = environment({ entries: [hit("grid", "yes"), hit("grid", "yes")] });

    await expect(runCssProbe(fake, { timeoutMs: 120, settleMs: 0 })).resolves.toEqual({
      grid: ["yes"],
    });
  });

  it("returns no hits, not a failure, when the stylesheet loaded but no hit file did", async () => {
    const { fake } = environment({ entries: [] });

    await expect(runCssProbe(fake, { timeoutMs: 120, settleMs: 0 })).resolves.toEqual({});
  });

  it("loads this reading's probe stylesheet and adds one hidden element per possible hit", async () => {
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
    ["the token is not a UUID v4", { token: "../../etc" }],
  ])("returns null and cleans up when %s", async (_, options: FakeOptions) => {
    const { fake } = environment(options);

    await expect(runCssProbe(fake, FAST)).resolves.toBeNull();
    expect(document.querySelector(".fpm-css-probe")).toBeNull();
    expect(document.querySelector("link")).toBeNull();
  });

  it("returns null when reading the browser's timing list throws", async () => {
    const { fake } = environment();
    fake.performance = {
      getEntriesByType: () => {
        throw new Error("denied");
      },
    };

    await expect(runCssProbe(fake, FAST)).resolves.toBeNull();
  });

  it("waits for the media answers too, which a slow page loads after the feature answers", async () => {
    const { fake } = environment({ entries: allAwaitedHits(PROBE_SESSION, 200) });
    const start = Date.now();

    const hits = await runCssProbe(fake, { timeoutMs: 1000, settleMs: 0 });

    expect(Date.now() - start).toBeGreaterThanOrEqual(200);
    expect(hits?.["color-scheme"]).toEqual(["light"]);
  });

  it("stops waiting at the deadline and returns the hits that loaded by then", async () => {
    const { fake } = environment({
      entries: [hit("grid", "yes"), hit("has", "no", PROBE_SESSION, 5000)],
    });
    const start = Date.now();

    await expect(runCssProbe(fake, { timeoutMs: 120, settleMs: 0 })).resolves.toEqual({
      grid: ["yes"],
    });
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("stops waiting as soon as every awaited test answered", async () => {
    const { fake } = environment();
    const start = Date.now();

    await runCssProbe(fake, { timeoutMs: 2000, settleMs: 0 });

    expect(Date.now() - start).toBeLessThan(500);
  });
});

describe("createCssProbeLoader", () => {
  it("runs the probe once per reading, however many signals ask", async () => {
    const { fake, randomUUID } = environment();
    const load = createCssProbeLoader(fake, FAST);

    const [first, second] = await Promise.all([load(), load()]);

    expect(first).toBe(second);
    expect(randomUUID).toHaveBeenCalledTimes(1);
  });
});
