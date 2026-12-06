import { CSS_PROBE_SESSION_TTL_MS } from "@edge/css-probe/constants/css-probe.constants";
import type { CssProbeResultResponse } from "@/shared/types/api.types";
import { isCssProbeTarget, listCssProbeTargets } from "@/shared/utils/css-probe-catalogue.utils";

/** The hits of one probe session, in memory only. */
export interface ProbeSession {
  /** When the session was created, in milliseconds since the epoch. */
  createdAt: number;
  /** Recorded hits as `test/value` keys. */
  hits: Set<string>;
}

/** Most hits one session can hold: every catalogue target once. */
const MAX_HITS = listCssProbeTargets().length;

/** Starts an empty session. */
export function createProbeSession(now: number): ProbeSession {
  return { createdAt: now, hits: new Set() };
}

/** Whether the session is past its lifetime and must no longer accept or return hits. */
function expired(session: ProbeSession, now: number): boolean {
  return now - session.createdAt > CSS_PROBE_SESSION_TTL_MS;
}

/**
 * Records one hit. Ignored (returns `false`) when the pair is not in the catalogue, the session is
 * older than two minutes, or already holds every possible hit; repeats are stored once.
 *
 * @example
 * recordHit(session, "grid", "yes", Date.now()); // true
 */
export function recordHit(
  session: ProbeSession,
  test: string,
  value: string,
  now: number,
): boolean {
  if (!isCssProbeTarget(test, value) || expired(session, now)) return false;
  if (session.hits.size >= MAX_HITS) return false;
  session.hits.add(`${test}/${value}`);
  return true;
}

/**
 * Returns the session's hits grouped by test and forgets them, so the result can be read only once;
 * an expired session returns nothing.
 *
 * @example
 * takeHits(session, Date.now()); // { hits: { grid: ["yes"], "color-scheme": ["dark"] } }
 */
export function takeHits(session: ProbeSession, now: number): CssProbeResultResponse {
  const hits: Record<string, string[]> = {};
  if (!expired(session, now)) {
    for (const key of [...session.hits].sort()) {
      const [test = "", value = ""] = key.split("/");
      hits[test] = [...(hits[test] ?? []), value];
    }
  }
  session.hits.clear();
  return { hits };
}
