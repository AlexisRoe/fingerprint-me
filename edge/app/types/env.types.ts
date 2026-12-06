import type { CssProbeSession } from "@edge/css-probe/durable-objects/css-probe-session.durable-object";

/** Bindings the worker receives from `wrangler.jsonc`. */
export interface Env {
  /** The static app (`dist/`), for requests that are not API calls. */
  ASSETS: Fetcher;
  /** CSS probe sessions, one memory-only Durable Object per probe token (see ADR 0007). */
  CSS_PROBE: DurableObjectNamespace<CssProbeSession>;
  /**
   * Per-IP request counter for `/api/*` (`ratelimits` in `wrangler.jsonc`, see ADR 0009). Cloudflare
   * keeps the count for the period only; nothing is persisted.
   */
  API_LIMITER: RateLimit;
}
