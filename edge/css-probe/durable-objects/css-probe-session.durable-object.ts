import { DurableObject } from "cloudflare:workers";
import type { Env } from "@edge/app/types/env.types";
import {
  createProbeSession,
  type ProbeSession,
  recordHit,
  takeHits,
} from "@edge/css-probe/services/probe-session.service";
import type { CssProbeResultResponse } from "@/shared/types/api.types";

/**
 * One CSS probe session (one per token, addressed with `idFromName(token)`). Holds its hits in memory
 * only and never touches Durable Object storage, so nothing outlives the object: once idle it is
 * evicted and the hits are gone. See ADR 0007.
 */
export class CssProbeSession extends DurableObject<Env> {
  /** The hits so far; starts when the object is first addressed. */
  readonly #session: ProbeSession = createProbeSession(Date.now());

  /** Records a hit the probe stylesheet caused; returns whether it was accepted. */
  async recordHit(test: string, value: string): Promise<boolean> {
    return recordHit(this.#session, test, value, Date.now());
  }

  /** Returns the hits and forgets them. */
  async takeHits(): Promise<CssProbeResultResponse> {
    return takeHits(this.#session, Date.now());
  }
}
