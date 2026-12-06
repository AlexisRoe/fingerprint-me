import {
  CSS_PROBE_RESULT_TIMEOUT_MS,
  CSS_PROBE_SETTLE_MS,
  CSS_PROBE_TIMEOUT_MS,
} from "@/app/config/fingerprint.config";
import {
  CSS_PROBE_AWAITED_MEDIA_TESTS,
  CSS_PROBE_POLL_MS,
} from "@/css-probe/constants/css-probe.constants";
import { parseCssProbeResult } from "@/css-probe/schema/css-probe-result.schema";
import type { CssProbeHits } from "@/css-probe/types/css-probe.types";
import {
  CSS_FEATURE_TESTS,
  CSS_PROBE_BLOCK,
  CSS_PROBE_PATH_PREFIX,
  CSS_PROBE_TOKEN_PATTERN,
} from "@/shared/constants/css-probe-catalogue.constants";
import { listCssProbeTargets } from "@/shared/utils/css-probe-catalogue.utils";

/** The `fetch` the client uses for the result; tests pass a fake. */
export type CssProbeFetch = (input: string, init: RequestInit) => Promise<Response>;

/** The browser parts the probe needs; tests pass fakes. */
export interface CssProbeEnvironment {
  /** Document the probe elements and the stylesheet are added to (and removed from again). */
  document: Document;
  /** Source of the random session token. */
  crypto: Pick<Crypto, "randomUUID">;
  /** Resource timing, to see which hit requests the stylesheet caused have finished. */
  performance: Pick<Performance, "getEntriesByType">;
  /** Used for the result request. */
  fetchFunction: CssProbeFetch;
}

/** Options of {@link runCssProbe}. */
export interface CssProbeOptions {
  /** Longest to wait for the stylesheet and hits, in milliseconds; defaults to `CSS_PROBE_TIMEOUT_MS`. */
  timeoutMs?: number;
  /** Longest the result request may take, in ms; defaults to `CSS_PROBE_RESULT_TIMEOUT_MS`. */
  resultTimeoutMs?: number;
  /** Extra wait for media hits still in flight, in milliseconds; defaults to `CSS_PROBE_SETTLE_MS`. */
  settleMs?: number;
}

/** The real browser environment. */
function browserEnvironment(): CssProbeEnvironment {
  return {
    document,
    crypto,
    performance,
    fetchFunction: (input, init) => fetch(input, init),
  };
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

/** Whether every awaited test already has a finished hit request. */
function allAwaitedAnswered(environment: CssProbeEnvironment, token: string): boolean {
  const prefix = `${CSS_PROBE_PATH_PREFIX}${token}/hit/`;
  const tests = new Set<string>();
  for (const entry of environment.performance.getEntriesByType("resource")) {
    const path = new URL(entry.name, "http://probe.invalid").pathname;
    if (path.startsWith(prefix)) tests.add(path.slice(prefix.length).split("/")[0] ?? "");
  }
  return AWAITED_TESTS.every((test) => tests.has(test));
}

/**
 * Runs the CSS-only probe once: adds invisible probe elements and this session's probe stylesheet
 * (`/api/css/<token>/probe.css`), lets the browser's styling alone fetch the hit URLs whose
 * `@supports` and `@media` conditions hold, waits until every feature and the media settings all
 * engines report have answered, then asks the server which hits arrived. Script only starts the
 * probe and reads the answer; it never evaluates a condition itself. The elements and
 * the stylesheet are removed afterwards in every case.
 *
 * Resolves to the validated hits, or `null` when the stylesheet did not load (no worker, offline),
 * the result request failed or its answer was invalid. Never rejects.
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

    const response = await environment.fetchFunction(`${CSS_PROBE_PATH_PREFIX}${token}/result`, {
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(options.resultTimeoutMs ?? CSS_PROBE_RESULT_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return parseCssProbeResult(await response.json());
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
