# 0007: CSS-only probes with a memory-only Durable Object

- Status: superseded by [0011](0011-css-probe-hits-as-static-files.md)
- Date: 2026-12-06
- Extends: [0006](0006-stateless-edge-api.md)

## Context

Two signals can be read by a page's styling alone, without any script: which newer CSS features the browser
supports (`@supports`) and the visitor's display settings (`@media`: colour scheme, motion, contrast, colour
range, pointer, display mode). The page wants to show that blocking scripts does not stop this, so the answers
must really be decided by CSS. A stylesheet cannot report back except by loading URLs, and those loads reach the
server one by one, so the server has to collect them until the page asks for the result. Workers are stateless
and a request may reach any isolate; 0006 promised that nothing is stored.

## Decision

- The browser makes a random token per reading (`crypto.randomUUID()`, lowercase UUID v4) and loads
  `/api/css/<token>/probe.css`. The worker generates it **only from the shared catalogue**
  (`src/shared/constants/css-probe-catalogue.constants.ts`) and the validated token: for each feature an
  `@supports` rule and its `not` twin, for each media value an `@media` rule, each giving one off-screen probe
  element a background image `/api/css/<token>/hit/<test>/<value>`. The browser fetches exactly the URLs whose
  conditions hold; script only adds the elements and the stylesheet and reads the result.
- `GET /api/css/<token>/hit/<test>/<value>` records the hit in a **Durable Object `CssProbeSession` addressed
  by `idFromName(token)`**, so all hits of one reading meet in one place. The object keeps hits **in memory
  only** (it never calls the storage API), accepts only catalogue pairs, at most one per target, and nothing
  after 120 seconds. Once idle, Cloudflare evicts it and the hits are gone.
- `GET /api/css/<token>/result` returns the hits once and clears them.
- Tokens that are not a lowercase UUID v4, tests or values outside the catalogue, and any other sub-path get a
  404 `{"error":"not_found"}`; the route only accepts `GET`. Stylesheet and hits are `no-store`, `nosniff`,
  same-origin. No CSP change is needed (`style-src 'self'`, `img-src 'self'`).
- The class is declared with `new_sqlite_classes` (required on the free plan); the SQLite storage stays unused.
- The page footer discloses the probe and its two-minute memory.

## Consequences

- This is the one exception to "stateless" in 0006: up to two minutes of in-memory state per reading, holding
  only which catalogue conditions matched for a random token, never an IP address, header or other request data.
- A reading costs about 60 small requests to the same origin (cheap over HTTP/2 and HTTP/3) and one Durable
  Object.
- The token is chosen by the browser, so anyone may fill a session with catalogue hits; that only changes what
  that same token's reader sees. Sessions are capped and short-lived, so there is nothing to exhaust or to leak
  across visitors (another visitor would have to guess a random UUID).
- Display settings stay out of the browser ID (an automatic light/dark switch at sunset would change it); CSS
  feature support is part of it, like the browser version.
- Without the worker (plain `vite` dev server without `dev:edge`) the probe stylesheet does not load and both
  signals end as `failed`.
