# 0011: CSS probe hits as static files, read from Resource Timing

- Status: accepted
- Date: 2026-12-07
- Supersedes: [0007](0007-css-probes-in-memory-durable-object.md)
- Extends: [0006](0006-stateless-edge-api.md)

## Context

The CSS-only probe (0007) made the browser load one URL per matching `@supports` or `@media` condition. The
`/api/css/<token>/hit/<test>/<value>` route recorded each load in a Durable Object, and `/result` handed the hits
back to the page. A reading therefore cost about 60 worker requests, as many rate-limiter checks and about 57
Durable Object requests (#37). That limited the free plan to about 1,600 readings a day. With 300 API requests
per IP and minute (0009), it also allowed only about 5 readings a minute from one IP, shared by everyone
behind the same NAT.

A single request can't replace the hits while CSS alone decides the answers. A stylesheet reports back only by
loading one URL per condition that holds: `url()` doesn't substitute `var()`, and one URL per combination of
answers would be 2^44 URLs.

## Decision

- **The probe stylesheet stays on the worker:** `/api/css/<token>/probe.css`, generated from the shared
  catalogue and the validated token. Its rules are unchanged; each one now loads the static file
  `/css-probe/hit.gif?t=<token>&test=<test>&value=<value>` (`buildCssProbeHitUrl`, shared by the worker and the
  app).
- **The hit file is outside `run_worker_first` (`/api/*`):** Cloudflare serves it from the static assets and
  ignores the query string, so no worker code runs and no rate limit is counted for it. It is a 43-byte
  transparent GIF, served with `Cache-Control: no-store` (`public/_headers`) and the global security headers.
- **The page reads the answers itself:** it reads the hit files this reading loaded from Resource Timing
  (`performance.getEntriesByType("resource")`). The same list already told the probe when to stop waiting.
  `parseCssProbeHitUrl` accepts an entry only when all of these hold, and ignores it otherwise:
  - it is on the page's origin, at exactly the hit path, without a fragment;
  - it has exactly the three parameters, once each;
  - it has this reading's token;
  - it names a catalogue test and value.
- **A new token per reading** makes every hit URL new, so the browser loads it again. Every reading clears
  Resource Timing first (#38), because the browser stops recording once its 250-entry list is full.
- **Removed:** the `hit` and `result` routes and the `CssProbeSession` Durable Object. Migration `v2`
  (`deleted_classes`) deletes the class on the next deploy.
- **The page footer** now says that the browser loads plain files that Cloudflare delivers, that the page reads
  which ones loaded, and that nothing is recorded.

## Consequences

- **Requests per reading:** 2 worker requests (`/api/info`, `probe.css`) and no Durable Object request, down
  from about 60 worker requests and 57 Durable Object requests. The rate limit (0009) now allows about 150
  readings a minute per IP.
- **The server is stateless again (0006):** the only exception, two minutes of in-memory hits, is gone. So is
  the "anyone can fill a session for a token" case from 0007.
- **Static hits aren't rate-limited, but they run none of our code.** They return the same 43 bytes to anyone,
  and Cloudflare's own protection covers them, as it does every other static file.
- **The answers now come from the page's own Resource Timing list.** Only scripts in the page can add entries
  to it, and such a script could change the answers anyway. Entries are still validated like any untrusted
  input.
- **Browser support:** Resource Timing is available in all current engines. The answers matched the old
  probe's in Chromium and WebKit. If an engine records no entries, the probe returns no hits, and both
  signals say `blocked`, as they would with images blocked.
- **Ad blockers:** paths must avoid words like `pixel`, `beacon`, `track` or `fingerprint`. Common filter lists
  block first-party URLs with those words, and a test guards the path. EasyList, EasyPrivacy, uBlock, AdGuard
  and Fanboy block nothing of the probe today.
- **No CSP change is needed:** `style-src 'self'` and `img-src 'self'` still cover everything.
