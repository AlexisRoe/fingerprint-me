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

What could go wrong, what prevents it, and which risks remain is in the
[threat model](docs/security/threat-model.md). How security is handled in day-to-day work is described in the
[security checklist](docs/guides/security-checklist.md).
