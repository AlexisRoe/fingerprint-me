import { routeRequest } from "@edge/app/router";
import type { Env } from "@edge/app/types/env.types";

export { CssProbeSession } from "@edge/css-probe/durable-objects/css-probe-session.durable-object";

/**
 * The Cloudflare Worker: answers `/api/*` (see `routeRequest`) and serves the static app for
 * everything else. Configured in `wrangler.jsonc`.
 */
export default {
  fetch: (request, env) => routeRequest(request, env),
} satisfies ExportedHandler<Env>;
