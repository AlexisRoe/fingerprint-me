# 0014: The strictest headers under which every signal still reads the same

- Status: accepted
- Date: 2026-12-25
- Amends: [0004](0004-deploy-via-cloudflare-workers.md)
- Amended by: [0016](0016-headers-from-minerva-ui-lib.md), which moves the values to `minerva-ui-lib`

## Context

The app shows what a browser gives away, so a header that switches a browser feature off can change what the page
reports. The first headers were careful for that reason: the Content Security Policy started from `'self'`, and
`Permissions-Policy` blocked 8 features. The owner decided on 25 December 2026: as strict as possible without losing a
function ([spec 0001](../specs/0001-quick-fixes-and-strict-headers.md)).

## Decision

- **Content Security Policy:** `default-src 'none'`, so every kind of request has to be allowed by name.
  `worker-src 'none'`, because the app starts no worker. The other directives stay.
- **`Permissions-Policy`** blocks 45 features the app never uses. The list is `BLOCKED_BROWSER_FEATURES` in
  `src/app/config/deployment.config.ts`; a test keeps `public/_headers` equal to it. Browsers skip names they don't know;
  Chromium notes each one in the console (on Linux: `bluetooth`).
- **New headers:** `X-Frame-Options: DENY`, `Origin-Agent-Cluster: ?1`, `X-Permitted-Cross-Domain-Policies: none`.

Deliberately not used, because they change what the app reads:

| Setting | What it changes |
| --- | --- |
| Blocking `encrypted-media` | The media signal loses the copy-protection systems |
| Blocking `ch-ua-*` | The version signal and the browser ID change, and the client hints check loses its result |
| Blocking the other features the permissions signal asks for, such as `midi` or `local-fonts` | The permissions signal and the browser ID change |
| `Cross-Origin-Embedder-Policy` | The timer and tampering signals change |
| `trusted-types 'none'` | Nothing it reads, but the app's start-up code creates the `default` policy and would have to change |

## Consequences

- An injected script finds nearly every device and sign-in feature blocked, can start no worker and can load nothing
  from another site.
- **A new signal or feature can need a blocked one.** Take it off the list, change `public/_headers`, and compare the
  readings before and after.
- A new entry on the list needs the same comparison, in Chromium, Firefox and WebKit. `e2e/headers.spec.ts` only
  proves that nothing the page does breaks a policy, not that the values are the same.
- WebRTC is not covered by the Content Security Policy. The app needs it for one signal, so this risk remains.
