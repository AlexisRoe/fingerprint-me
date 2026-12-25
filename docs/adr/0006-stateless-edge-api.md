# 0006: A stateless edge API in the same Cloudflare Worker

- Status: accepted
- Date: 2026-12-05
- Extends: [0004](0004-deploy-via-cloudflare-workers.md)

## Context

Some signals exist only on the server side of the connection: the IP address and its reverse DNS name, the
IP-based location, the network (ASN), the Cloudflare data centre, TCP/QUIC round-trip time, TLS and HTTP details
and the client hints sent as headers. The page promises that nothing is logged or stored, and the app already
deploys as a Cloudflare Worker with static assets.

## Decision

- The same Worker gets a script (`edge/app/main.ts`). `assets.run_worker_first: ["/api/*"]` runs it only for API
  calls; every other path stays a static asset served without invoking the script.
- `GET /api/info` echoes what the edge sees (`InfoResponse` in `src/shared/types/api.types.ts`, shared with the
  app). It is **stateless**: no KV, D1, Durable Object or cache; `observability.enabled: false` so Cloudflare
  keeps no Worker logs; `Cache-Control: no-store`; and wrangler's telemetry is off (`send_metrics: false`).
- **Data minimisation in the echo**: `Cookie`, `Authorization`, `Proxy-Authorization` and `cf-access-*` headers
  are never echoed (a page script must not read what it otherwise cannot); `tlsClientRandom` is left out (it is
  per connection and identifies nothing); header count and value length are capped.
- **Reverse DNS** is the Worker's only outbound request: a DNS-over-HTTPS PTR query to the fixed host
  `cloudflare-dns.com`, with the query name built only from the validated connecting IP (never from request
  input), a 1.5 s timeout, and a validated answer (PTR records, host name syntax, at most 253 characters).
  Failures yield `null`, never an error.
- Only `GET` is answered (405 with `Allow: GET` otherwise), unknown API paths get 404, unexpected errors a 500
  whose body is only `{"error":"internal_error"}`. No CORS headers: the API is same-origin only.
- API responses carry their own security headers (`nosniff`, `default-src 'none'`, `frame-ancestors 'none'`,
  `no-referrer`, CORP same-origin), because `public/_headers` only applies to static assets.
- `public/_headers` sends `Accept-CH` for the high-entropy client hints so Chromium includes them on later
  requests such as `/api/info`.
- The Worker lives in `edge/` with the same domain/kind structure as `src/` (guarded by the convention test),
  its own `tsconfig.edge.json` (Workers types, `@edge/*` alias) and its own Vitest project (Node environment).
  End-to-end tests run against `wrangler dev`, so they exercise the real routes next to the static app.

## Consequences

- IP and location are personal data under the GDPR; the API only reflects them to the visitor who sent them and
  keeps nothing, which must stay true for every future endpoint. ([0007](0007-css-probes-in-memory-durable-object.md)
  made one exception, short-lived in-memory state; [0011](0011-css-probe-hits-as-static-files.md) removed it again.)
- Enterprise-only fields (Bot Management, JA3/JA4) are `null` on the current plan; the app must handle missing
  fields everywhere.
- `wrangler dev` downloads a sample `cf` object from Cloudflare for local development; this is development
  tooling only.
