# 0004: Deploy via Cloudflare Workers (static assets)

- Status: accepted
- Date: 2026-12-05

## Context

The app is a set of static files today; the concept adds a small edge endpoint (`/api/info`) later. It needs
HTTPS on one stable origin and security headers a meta tag cannot set (`frame-ancestors`, HSTS). The sibling
projects already deploy this way.

## Decision

- Cloudflare Workers serves `dist` as static assets (`wrangler.jsonc`, SPA fallback to `index.html`) on the
  custom domain **https://fingerprint-me.mnrv.cc**. The `workers.dev` and preview URLs are disabled.
- Cloudflare Workers Builds deploys every push to `main`: build command `npm ci && npm run build`, deploy
  command `npx wrangler deploy`, Node version from `.nvmrc`. No Cloudflare credentials in GitHub.
- `public/_headers` sends the build's Content Security Policy (`src/app/config/deployment.config.ts`, shared
  with the meta tag the build injects) plus `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options`,
  `Referrer-Policy: no-referrer`, COOP/CORP and a restrictive `Permissions-Policy`.
- A default Trusted Types policy (`src/app/trusted-types.ts`) only lets same-origin `/assets/*.js` through
  script URL sinks.
- `src/app/config/deployment.config.test.ts` keeps the headers, the CSP and the routing in sync.

## Consequences

- The PR checks are the quality gate: whatever reaches `main` is deployed.
- The Workers Builds connection and the custom domain are configured once in the Cloudflare dashboard.
- Adding `/api/info` later means a Worker script and `run_worker_first`; the CSP's `connect-src 'self'`
  already allows it.
