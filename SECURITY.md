# Security policy

Minerva: fingerprint me is an educational website that shows visitors what a website can learn about their
browser. It has no accounts and no database. Collected values are shown to the visitor only; the only thing kept is the
visitor's own display preferences, in their browser's localStorage. A small stateless API on the edge
(`GET /api/info`) reflects what the server sees about a request back to the visitor and stores nothing.
If a connection to the site fails, the browser may report that to Cloudflare, which hosts it
([Network Error Logging](docs/edge.md#settings-in-the-cloudflare-dashboard)); no collected value is part of it.

## Supported versions

Only the latest release gets security fixes. Fixes are released as a new version; there are no backports.

## Reporting a vulnerability

**Please do not open a public issue, discussion or pull request for a security problem.**

Report it privately through GitHub:
[Security → Report a vulnerability](https://github.com/AlexisRoe/minerva-fingerprint-me/security/advisories/new).

Please include the affected version and browser, what an attacker can achieve and what they need, steps or a
minimal proof of concept, and a suggested fix if you have one.

This is a small project maintained in spare time, so responses are best effort. The aim is to acknowledge a
report within a week, agree on the impact with you, and publish a fix and a GitHub security advisory before any
details are made public. Reporters are credited in the advisory unless they prefer otherwise.

## Scope

In scope: the code in this repository and the app as built from it, in particular:

- **Persisted data**: tampered localStorage contents that are not rejected on load or that crash the app;
- **Script execution**: anything that bypasses the Content Security Policy or the Trusted Types policy;
- **Data leaving the browser**: collected values sent anywhere, or stored beyond the visitor's preferences;
- **Edge API**: echoing credentials (cookies, authorization), logging or storing request data, requests to
  hosts other than Cloudflare's DNS-over-HTTPS resolver, error responses that leak internals, or a way
  around the fetch-metadata gate or the rate limit from a browser;
- **Supply chain**: a vulnerable or malicious dependency, or weaknesses in the CI workflows.

Out of scope: attacks that need full control of the device or browser profile; vulnerabilities in browsers or
third-party packages without an impact on this app (please report those upstream); and the fingerprinting
techniques themselves, which the app demonstrates on purpose.

## How the app is secured

- **Strict Content Security Policy** in production builds: `default-src 'none'` with only same-origin
  sources allowed by name, no inline scripts, no workers, `object-src 'none'`,
  `base-uri 'none'`, `form-action 'none'`, and `require-trusted-types-for 'script'`
  with a default Trusted Types policy that only admits the app's own built scripts.
- **Security headers** on the deployment (https://fingerprint-me.mnrv.cc, `public/_headers`): the same CSP as a
  header plus `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: no-referrer`, COOP/CORP, `X-Frame-Options: DENY` and a `Permissions-Policy` that blocks 45
  browser features. What is deliberately not blocked, and why:
  [ADR 0014](docs/decisions/0014-strict-security-headers.md).
- **Stateless edge API** ([ADR 0006](docs/decisions/0006-stateless-edge-api.md)): GET only, no logs
  (Workers observability off), `no-store`, no CORS, credentials and access tokens never echoed, its own
  security headers (HSTS and `X-Frame-Options: DENY` included), and a reverse DNS lookup only for the
  validated connecting IP, to a fixed host.
- **API abuse limits** ([ADR 0009](docs/decisions/0009-api-fetch-metadata-gate-and-rate-limit.md)): requests
  another website makes the browser send (`Sec-Fetch-Site` other than `same-origin`/`none`) get 403, and each
  IP gets 300 API requests per minute (429 with `Retry-After` above), checked before any lookup.
  The counter lives in Cloudflare's memory for the period only and is never stored.
- **No HTML or code injection sinks**: React renders all text escaped; `dangerouslySetInnerHTML` and `eval`
  are lint errors.
- **Persisted data is untrusted**: it is validated against an allowlist on load; anything invalid falls back
  to the defaults ([ADR 0003](docs/decisions/0003-state-in-localstorage.md)).
- **Supply chain**: exact-pinned dependencies installed from the lockfile, `npm audit` and registry signature
  verification, a 7-day release-age cooldown for npm installs and Dependabot updates (only the owner's
  own `minerva-ui-lib` is exempt from it on install,
  [ADR 0012](docs/decisions/0012-npm-cooldown-exemption-for-minerva-ui-lib.md)), dependency install scripts denied unless reviewed (an unreviewed one fails the install), GitHub Actions pinned to
  commit SHAs, and a secret scan (gitleaks) before every commit and on every pull request.

## Automated checks

GitHub Actions start without any permission, each job gets only what it needs, and none keeps the checkout
credentials. Each concern has its own workflow ([ADR 0001](docs/decisions/0001-ci-and-supply-chain-pipelines.md)): Security (CodeQL, dependency
review, fixed versions, audit and signatures, gitleaks, zizmor; also every night), PR checks (title and description, commitlint, release, gitleaks), Lint,
Test (coverage thresholds) and Build (production build + Playwright).

How security is handled in day-to-day work is described in
[docs/agents/security-checklist.md](docs/agents/security-checklist.md).
