# 0009: A fetch-metadata gate and a per-IP rate limit for the edge API

- Status: accepted
- Date: 2026-12-06
- Extends: [0006](0006-stateless-edge-api.md)
- Amended by: [0011](0011-css-probe-hits-as-static-files.md) (CSS probe hits no longer reach the API: a
  reading now costs 2 API requests, and there is no Durable Object left)

## Context

`/api/*` is reachable by anyone on the internet. Issue #9 reviewed it against a generic API-hardening checklist.
Most items were already in place (GET only, no CORS, `no-store`, no echoed credentials, errors without
internals, `workers.dev` and preview URLs disabled). Three gaps remained:

- any website could make its visitors' browsers call `/api/*` (hot-linking that burns the request quota and
  the DNS-over-HTTPS lookups);
- nothing limited a script that floods the API, and every random CSS-probe token
  (`/api/css/<uuid>/…`) creates a Durable Object;
- API responses had no HSTS and no `X-Frame-Options`, unlike the static assets.

One page load sends about 65 API requests: about 60 CSS-probe hits, `probe.css`, `result` and `info`.
"Read again" sends them again.

## Decision

Every `/api/*` request passes these gates in order, before any reverse lookup or Durable Object access:

1. **Method**: anything but `GET` → 405 (unchanged).
2. **Fetch metadata**: when `Sec-Fetch-Site` is present and is not `same-origin` or `none` → 403
   `{"error":"forbidden"}`. Browsers set this header themselves and pages cannot change it, so other sites
   can't use their visitors' browsers to call the API. A missing header passes (curl, old browsers); those
   clients can call the API directly anyway, and the rate limit covers them.
3. **Rate limit**: a Workers `ratelimits` binding `API_LIMITER`, 300 requests per 60 s, keyed on
   `cf-connecting-ip` (requests without it share one bucket). Over the limit → 429
   `{"error":"too_many_requests"}` with `Retry-After: 60`. If the limiter fails, the answer is a 500, never a
   pass (fail closed).

All JSON responses, the probe stylesheet and the hit responses also carry `Strict-Transport-Security` (the
value from `public/_headers`). JSON responses add `X-Frame-Options: DENY` for browsers that ignore CSP
`frame-ancestors`.

**"Nothing stored" still holds.** The rate limiter keeps a counter per IP for the current period, in
Cloudflare's memory, local to the data centre. It is not persisted, not logged and not readable by the Worker
or anyone else. The Worker only learns allowed or denied.

**Local development and e2e tests** run `wrangler dev --env local`. Wrangler enforces rate limits locally
too, and every local request comes from one IP, so the parallel e2e page loads would hit 429. The `local`
environment raises the limit to 100,000 per 60 s and has no routes, so deploying it by mistake cannot take
the custom domain. Production deploys use the top-level configuration (300 / 60 s).

A zone-level WAF rate-limiting rule on `/api/` (about 150 requests per 10 s per IP) is a second layer
outside the Worker. It is configured in the Cloudflare dashboard, not in this repository.

### Rejected

- **Requiring an `Origin` header**: browsers send no `Origin` on same-origin `GET` `fetch` or on CSS image
  loads, so the app's own calls would get 403. `Sec-Fetch-Site` gives the same protection without that problem.
- **A per-build token (`X-Build-Token`)**: anyone can read it in the JS bundle, CSS image hits cannot carry
  it, and it needs a secret injected per build. It adds nothing over the fetch-metadata gate and the rate limit.
- **Cloudflare Turnstile**: it needs a third-party script from `challenges.cloudflare.com`. That breaks the
  CSP `'self'` and the promise that nothing goes to third parties. The API also runs on page load, not on a
  user action.
- **A service-binding gateway Worker**: overkill for one Worker with two routes.
- **An allowlist of echoed headers**: showing visitors their own headers is the point of the demo. The
  denylist of credentials (ADR 0006) stays.
- **Bot Fight Mode**: on the Free plan it can't be limited to a path. A challenge page breaks the JSON and CSS
  calls, and it would hit Tor and privacy-browser users, who are the app's audience.

## Consequences

- A visitor who reloads more than about four times a minute gets "no server info" for the rest of that
  minute. The app already handles any non-OK answer this way.
- Many visitors behind one shared IP (carrier NAT, office) share the budget. Lower the limit only with that
  in mind.
- Non-browser clients can still call the API by sending no `Sec-Fetch-Site`. They are limited by rate only.
- `namespace_id` `1001` must stay unique within the Cloudflare account.
