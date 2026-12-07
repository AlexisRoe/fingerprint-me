import { CSS_PROBE_SETTLE_MS, CSS_PROBE_TIMEOUT_MS } from "@/app/config/fingerprint.config";
import {
  CSS_PROBE_AWAITED_MEDIA_TESTS,
  CSS_PROBE_POLL_MS,
} from "@/css-probe/constants/css-probe.constants";
import type { CssProbeHits } from "@/css-probe/types/css-probe.types";
import {
  CSS_FEATURE_TESTS,
  CSS_PROBE_BLOCK,
  CSS_PROBE_PATH_PREFIX,
  CSS_PROBE_TOKEN_PATTERN,
} from "@/shared/constants/css-probe-catalogue.constants";
import { listCssProbeTargets, parseCssProbeHitUrl } from "@/shared/utils/css-probe-catalogue.utils";

/** The browser parts the probe needs; tests pass fakes. */
export interface CssProbeEnvironment {
  /** Document the probe elements and the stylesheet are added to (and removed from again). */
  document: Document;
  /** Source of the random session token. */
  crypto: Pick<Crypto, "randomUUID">;
  /** Resource Timing: which hit files the stylesheet made the browser load, i.e. the answers. */
  performance: Pick<Performance, "getEntriesByType">;
}

/** Options of {@link runCssProbe}. */
export interface CssProbeOptions {
  /** Longest to wait for the stylesheet and hits, in milliseconds; defaults to `CSS_PROBE_TIMEOUT_MS`. */
  timeoutMs?: number;
  /** Extra wait for media hits still in flight, in milliseconds; defaults to `CSS_PROBE_SETTLE_MS`. */
  settleMs?: number;
}

/** The real browser environment. */
function browserEnvironment(): CssProbeEnvironment {
  return { document, crypto, performance };
}

/** Resolves after `ms` milliseconds. */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Resolves `true` once the stylesheet loaded, `false` when it failed or the deadline passed. */
function stylesheetLoaded(link: HTMLLinkElement, deadline: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), Math.max(0, deadline - Date.now()));
    link.addEventListener("load", () => {
      clearTimeout(timer);
      resolve(true);
    });
    link.addEventListener("error", () => {
      clearTimeout(timer);
      resolve(false);
    });
  });
}

/** Tests whose hits the probe waits for: every feature test and the media tests all engines answer. */
const AWAITED_TESTS: readonly string[] = [
  ...CSS_FEATURE_TESTS.map((test) => test.id),
  ...CSS_PROBE_AWAITED_MEDIA_TESTS,
];

/**
 * The hits of this reading the browser has finished loading so far, by test, each value once. Only
 * hit files of this token on the page's own origin with a catalogue test and value count; any other
 * entry (earlier readings, other files, forged names) is ignored.
 */
function loadedHits(environment: CssProbeEnvironment, token: string): Record<string, string[]> {
  const origin = new URL(environment.document.baseURI).origin;
  const hits: Record<string, string[]> = {};
  for (const entry of environment.performance.getEntriesByType("resource")) {
    const hit = parseCssProbeHitUrl(entry.name, token, origin);
    if (!hit) continue;
    const values = hits[hit.test] ?? [];
    if (!values.includes(hit.value)) hits[hit.test] = [...values, hit.value];
  }
  return hits;
}

/** Whether every awaited test already has a loaded hit. */
function allAwaitedAnswered(environment: CssProbeEnvironment, token: string): boolean {
  const hits = loadedHits(environment, token);
  return AWAITED_TESTS.every((test) => test in hits);
}

/**
 * Runs the CSS-only probe once: adds invisible probe elements and this reading's probe stylesheet
 * (`/api/css/<token>/probe.css`), lets the browser's styling alone load the hit files whose
 * `@supports` and `@media` conditions hold, waits until every feature and the media settings all
 * engines report have answered (or the deadline passed), then reads which hit files of this reading
 * the browser loaded from Resource Timing (ADR 0011). Script only starts the probe and reads which
 * files loaded; it never evaluates a condition itself, and no server is asked for the answer. The
 * elements and the stylesheet are removed afterwards in every case.
 *
 * Expects Resource Timing to have been cleared at the start of the reading (#38), since the browser
 * stops recording once its list is full.
 *
 * Resolves to the validated hits (empty when no hit file loaded, e.g. blocked images), or `null` when
 * the stylesheet did not load (no worker, offline) or the timing list could not be read. Never
 * rejects.
 *
 * @example
 * const hits = await runCssProbe(); // { grid: ["yes"], "color-scheme": ["dark"], … } | null
 */
export async function runCssProbe(
  environment: CssProbeEnvironment = browserEnvironment(),
  options: CssProbeOptions = {},
): Promise<CssProbeHits | null> {
  const { document: page } = environment;
  const deadline = Date.now() + (options.timeoutMs ?? CSS_PROBE_TIMEOUT_MS);
  const container = page.createElement("div");
  const link = page.createElement("link");
  try {
    const token = environment.crypto.randomUUID();
    if (!CSS_PROBE_TOKEN_PATTERN.test(token)) return null;

    container.className = CSS_PROBE_BLOCK;
    container.setAttribute("aria-hidden", "true");
    for (const target of listCssProbeTargets()) {
      const element = page.createElement("span");
      element.className = target.className;
      container.append(element);
    }
    page.body.append(container);

    link.rel = "stylesheet";
    link.href = `${CSS_PROBE_PATH_PREFIX}${token}/probe.css`;
    const loaded = stylesheetLoaded(link, deadline);
    page.head.append(link);
    if (!(await loaded)) return null;
    // A busy page may postpone the style update that starts the hit requests; forcing layout starts
    // it now. Only geometry is read, never a probe answer.
    container.getBoundingClientRect();

    while (!allAwaitedAnswered(environment, token) && Date.now() < deadline) {
      await wait(CSS_PROBE_POLL_MS);
    }
    await wait(options.settleMs ?? CSS_PROBE_SETTLE_MS);

    return loadedHits(environment, token);
  } catch {
    return null;
  } finally {
    container.remove();
    link.remove();
  }
}

/**
 * A loader for one reading run: the first call runs the probe, later calls share its answer, so both
 * CSS signals cost one probe. Create a new loader for every run ("Read again").
 *
 * @example
 * const context = { serverInfo: createServerInfoLoader(), cssProbe: createCssProbeLoader() };
 */
export function createCssProbeLoader(
  environment?: CssProbeEnvironment,
  options?: CssProbeOptions,
): () => Promise<CssProbeHits | null> {
  let pending: Promise<CssProbeHits | null> | null = null;
  return () => {
    pending ??= runCssProbe(environment, options);
    return pending;
  };
}
