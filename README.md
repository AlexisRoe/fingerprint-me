# Minerva: fingerprint me

**See what your browser tells every website you visit, without cookies, logins or permission prompts.**

Minerva: fingerprint me is a small web app that reads the browser fingerprint of whoever opens it. It shows
the result live and explains every value. Nothing is stored or tracked: the readings stay in the visitor's
browser, and the only thing kept is the interface language they chose.

The project has two goals:

- **Education.** It teaches how browser fingerprinting works: which signals exist, how unique they are, how
  anti-fraud systems combine them, and how to defend against them. It is a learning project for its author and
  for anyone who wants to understand these methods, so the code, the decisions and the docs are written to be
  read.
- **Security by design.** Security is part of every decision, from the architecture down to the CI pipeline
  (see [Security](#security)).

> **Built with AI.** AI was used in every step of this project: research and fact validation with several
> models from different providers, coding, configuring the hosting provider, design reviews, code reviews and
> security reviews. A human made the decisions and reviewed the results.

> **Inspiration.** This project took inspiration from
> [FingerprintJS](https://github.com/fingerprintjs/fingerprintjs), the open-source browser fingerprinting
> library. Please have a look at it and support that project.

**Live:** https://fingerprint-me.mnrv.cc

## Table of contents

- [Short description](#short-description)
- [Screenshots](#screenshots)
- [Features](#features)
- [How to start](#how-to-start)
- [Commands](#commands)
- [Architecture](#architecture)
- [Code flow](docs/architecture.md#from-the-visit-to-the-id)
- [Security](#security)
- [Translations](#translations)
- [Decisions](#decisions)
- [Acknowledgements](#acknowledgements)
- [Licence](#licence)

## Short description

When the page opens, it runs 39 small collectors that read what a browser reveals: canvas and WebGL drawings,
installed fonts, audio processing, screen, languages, time zone, IP address and more. Each finished reading
is hashed with SHA-256. The hashes of the stable signals form a **browser ID**, which is computed in the page
and never sent anywhere. The page then estimates how many bits of identifying information the browser gives away.
It also checks whether the browser tells a consistent story: does the clock match the IP's location? Does the
user agent match the client hints? This is how VPNs, spoofing extensions and bots get noticed.

The app is a React single-page app served by a Cloudflare Worker. The worker also answers a small,
stateless API that reflects back what the server sees about the request.

## Screenshots

| Your browser ID | Mobile |
| --- | --- |
| ![The hero with a large drawing of the fingerprint, above the ID card with the scale of identifying bits](docs/screenshots/hero.png) | ![The same page on a phone](docs/screenshots/mobile.png) |

| Signal explorer | Consistency checks |
| --- | --- |
| ![The signal explorer with the installed-fonts card opened, showing its technical details](docs/screenshots/signals.png) | ![The consistency checks comparing what the browser says with what the connection shows](docs/screenshots/checks.png) |

![Under the hood: how the page works technically](docs/screenshots/under-the-hood.png)

![The same page in dark mode, which follows the system](docs/screenshots/dark.png)

<sub>The screenshots were taken on a local build with a sample location (Amsterdam) and network
("Example Telecom").</sub>

## Features

- **Browser ID card.** The ID, a fingerprint drawing generated from it, the number of signals read, the
  identifying bits, the browser and the location or time zone. "Read again" shows whether the ID stays the same.
- **39 signals in a signal explorer.** Search, filter by category or by source (script, CSS only, server) and
  sort them. Every card shows where the signal comes from, how reliable it is for tracking and how to block it.
- **Technical details on every card.** How the signal is read, what its raw value contains and links to the
  official specifications (W3C, WHATWG, IETF, Ecma, Khronos, Unicode, IANA). **All data received** shows the
  complete raw value, its SHA-256 and whether it counts towards the ID.
- **Server-side signals.** The edge worker reports the IP address and its reverse DNS name, the network (ASN),
  Cloudflare's location data, TLS and HTTP details, Client Hints and the request headers.
- **CSS-only signals.** Two signals are read without JavaScript: a probe stylesheet makes the browser load tiny
  images whose `@supports` and `@media` conditions hold. The images are a static file, and the page reads which
  ones loaded, so a reading costs only two worker requests
  ([ADR 0011](docs/adr/0011-css-probe-hits-as-static-files.md)).
- **12 consistency checks.** WebRTC vs. server address, clock vs. IP time zone, home network vs. data centre,
  network delay, languages, user agent, Client Hints, automation, tampering, GPU timing, country vs. language
  and private mode.
- **Experimental WebGPU timing test (opt-in).** It shows the newest research vector (DrawnApart, LockedApart,
  AtomicIncrement) by timing an atomic-counter shader for at most two seconds. The result never enters the ID.
- **Behaviour demo (opt-in).** Key hold times, typing gaps, pointer speed and straightness, plus an explained
  guess whether a person or a script made the input. It records only on its own field, never which keys.
- **What it means and how to protect yourself.** An explanation of the risks and a ladder of protections,
  from browser settings to the Tor Browser.
- **Download or copy the report.** The full reading as JSON, as a file or on the visitor's own clipboard. It is made in
  the browser and sent nowhere.
- **Light and dark**, as the system is set. Nothing is stored for it.
- **Under the hood and Further reading.** How the page works technically, plus dated links to studies,
  standards and guides.
- **English, German and Spanish**, on phones, tablets and desktops.

### Signals this app cannot read

Fingerprinting vendors also read the network layers below HTTP. On Cloudflare Workers, Cloudflare ends the TCP,
TLS and HTTP connections before the worker runs, so these never reach it:

- **TCP/IP stack (p0f):** initial TTL, window size and scale, MSS, TCP option order, DF bit and IP ID.
- **Raw TLS ClientHello:** the ordered cipher and extension lists, supported groups, EC point formats, ALPN,
  GREASE, ECH and session tickets. Only SHA-1 hashes of the ciphers and extensions are available (shown in the
  TLS signal); JA3 and JA4 need Cloudflare's Enterprise Bot Management.
- **HTTP/2 and HTTP/3 framing:** SETTINGS, WINDOW_UPDATE, pseudo-header order, priorities, HPACK/QPACK and QUIC
  transport parameters. The original header order is lost too.
- **Network type** beyond the built-in list of hosting networks (residential, mobile, VPN): this needs a
  commercial IP intelligence database.

`Accept-Encoding` is shown only as echoed, because Cloudflare may rewrite it. Old history leaks (`:visited`
timing, HSTS and favicon cache probes) are left out: browsers have closed or partitioned them, and probing a
visitor's history does not fit a transparent demo.

## How to start

Requirements:

- Node.js 26 (exact version in `.nvmrc`, e.g. `nvm use`);
- [gitleaks](https://github.com/gitleaks/gitleaks) for the secret scan (`brew install gitleaks`). The pre-commit hook
  runs it, and formats the staged files.

```bash
git clone https://github.com/AlexisRoe/minerva-fingerprint-me.git
cd minerva-fingerprint-me
npm ci               # install from the lockfile (also installs the git hooks)
npm run e2e:install  # download the Playwright browser (once)
npm run dev          # the worker (/api) and the interface's dev server together
```

Then open the URL that Vite prints. Before contributing, read [AGENTS.md](AGENTS.md): it is short, and
leads to the guide for each kind of task.

## Commands

```bash
npm run dev            # worker and interface together: starts dev:edge, waits for it, then dev:interface
npm run dev:interface  # vite dev server only (forwards /api to the worker; 503 with a hint without it)
npm run dev:edge       # build, then run the Cloudflare Worker locally on port 8787 (wrangler dev --env local)
npm run build          # tsc -b && vite build
npm run preview        # vite preview of the production build (static files only, no /api)
npm run typecheck      # tsc -b
npm run lint           # biome check
npm run format         # biome check --write . (formatting, import order and safe lint fixes)
npm test               # vitest run
npm run test:watch     # vitest in watch mode
npm run test:changed   # vitest run --changed (only tests affected by uncommitted changes)
npm run coverage       # vitest with coverage thresholds
npm run e2e:install    # download the Playwright browser (once)
npm run e2e            # playwright end-to-end tests against the production build, served by wrangler dev
npm run security       # npm audit + npm audit signatures
npm run check:library  # minerva-ui-lib doctor: are its headers, lint rules and install rules in place?
npm run check:pinned   # does every dependency, action and runner have a fixed version?
npm run check:pr       # are the title (PR_TITLE) and description (PR_BODY) of a pull request complete?
npm run check:release  # does this branch need a new version, and is the release complete?
npm run check:unused   # knip: files, exports and dependencies that nobody uses
npm run verify         # everything CI runs: check:pinned, check:release, lint, check:library, check:unused,
                       # typecheck, coverage, build and e2e (definition of done)
```

`npm run prepare` installs the git hooks (husky) and runs automatically with `npm ci`. Run a single test
with `npx vitest run path/to/file.test.ts`.

To skip commits that only changed the formatting in `git blame`, run
`git config blame.ignoreRevsFile .git-blame-ignore-revs` once. GitHub does it by itself.

## Architecture

The production app is one Cloudflare Worker on one domain. Requests to `/api/*` go to the worker's router;
everything else is served from the static assets of the Vite build. The browser makes exactly two outside
requests, both disclosed in the footer's disclaimer: one to its own worker and one WebRTC STUN request to
Cloudflare's public server.

```mermaid
flowchart LR
  subgraph Browser["Visitor's browser"]
    UI["React app<br/>views, components, hooks"]
    Stores["zustand stores<br/>fingerprint, behaviour: memory only<br/>settings: localStorage"]
    Signals["39 signal collectors<br/>src/signals"]
    Checks["Consistency checks<br/>src/checks"]
    UI --> Stores
    Stores --> Signals
    UI --> Checks
  end

  subgraph Cloudflare["Cloudflare Worker (edge/)"]
    Router["Router<br/>fetch-metadata gate, rate limit"]
    Assets["Static assets<br/>Vite build"]
    Info["GET /api/info<br/>what the server sees"]
    Probe["GET /api/css/{token}/probe.css<br/>CSS-only probe stylesheet"]
    Hit["/css-probe/hit.gif<br/>static probe hits"]
    Router --> Assets
    Router --> Info
    Router --> Probe
  end

  DoH["Cloudflare DNS over HTTPS<br/>reverse DNS lookup"]
  STUN["stun.cloudflare.com<br/>WebRTC STUN"]

  Browser -- "page and assets" --> Router
  Signals -- "server-info signals" --> Info
  Signals -- "probe stylesheet" --> Probe
  Signals -- "probe images, read back from Resource Timing" --> Hit
  Signals -- "WebRTC signal" --> STUN
  Info --> DoH
```

- **[Architecture](docs/architecture.md):** the folders, the stack, and how a reading becomes an ID.
- **[The edge](docs/edge.md):** what runs on Cloudflare, how a request passes the worker, and which settings protect
  the site.

## Security

Security by design is non-negotiable here. It covers the architecture, the code and the tooling:

- **No data leaves the browser.** No accounts, no database, no cookies, no logs. The ID is computed in the page.
  One exception carries no reading: a browser that cannot reach the site may report the failed connection to Cloudflare
  ([Network Error Logging](docs/edge.md#settings-in-the-cloudflare-dashboard)).
  Only the interface language is persisted, in localStorage, and validated against an allowlist on load
  ([ADR 0003](docs/adr/0003-state-in-localstorage.md)).
- **Strict Content Security Policy and Trusted Types.** No inline scripts, `default-src 'none'`,
  `require-trusted-types-for 'script'`, plus HSTS, COOP/CORP and a `Permissions-Policy` that blocks 45 browser features
  ([ADR 0014](docs/adr/0014-strict-security-headers.md)). The values come from `minerva-ui-lib`, and a saved copy shows
  every change ([ADR 0016](docs/adr/0016-headers-from-minerva-ui-lib.md)).
- **A stateless edge API.** GET only, `no-store`, no CORS, credentials never echoed, observability off
  ([ADR 0006](docs/adr/0006-stateless-edge-api.md)). Cross-site requests are rejected by a fetch-metadata
  gate, and each IP gets 300 requests per minute
  ([ADR 0009](docs/adr/0009-api-fetch-metadata-gate-and-rate-limit.md)).
- **All input is untrusted.** Server answers and persisted settings are validated against schemas, and the CSS
  probe's hits against its catalogue and the reading's token, before use. React escapes all text, and `dangerouslySetInnerHTML` and `eval` are lint errors.
- **Supply chain.** Exact-pinned dependencies installed from the lockfile, `npm audit` with registry signature
  checks, a 7-day release-age cooldown (only the owner's own `minerva-ui-lib` is exempt,
  [ADR 0012](docs/adr/0012-npm-cooldown-exemption-for-minerva-ui-lib.md)), dependency install scripts denied unless reviewed
  ([ADR 0010](docs/adr/0010-dependency-install-scripts-policy.md)), GitHub Actions pinned to commit SHAs, CodeQL, zizmor and a gitleaks
  secret scan before every commit and on every pull request
  ([ADR 0001](docs/adr/0001-ci-and-supply-chain-pipelines.md)).

The settings of the Cloudflare account that protect the site are listed in [docs/edge.md](docs/edge.md).
What could go wrong, and what prevents it, is in the [threat model](docs/security/threat-model.md).
Read [SECURITY.md](SECURITY.md) for how to report a vulnerability (privately, please).
Contributors follow the [security checklist](docs/guides/security-checklist.md).

## Translations

The interface is available in **English** (default), **German** and **Spanish**. The language follows the
browser on the first visit and can be changed with the switcher in the header; the choice is kept in
localStorage.

Texts live in `src/i18n/locales/{en,de,es}.json`, and English is the reference. When you add or change a key,
change it in all three files: a test fails when the keys or the `{{placeholders}}` differ. To add a language,
add its JSON file, import it in `src/i18n/constants/locale-resources.constants.ts` and list it in
`src/i18n/constants/languages.constants.ts` ([ADR 0005](docs/adr/0005-i18n-with-react-i18next.md)).

## Decisions

- [0001 CI and supply-chain pipelines](docs/adr/0001-ci-and-supply-chain-pipelines.md)
- [0002 Code structure and documentation](docs/adr/0002-code-structure-and-documentation.md)
- [0003 State in localStorage](docs/adr/0003-state-in-localstorage.md)
- [0004 Deploy via Cloudflare Workers](docs/adr/0004-deploy-via-cloudflare-workers.md)
- [0005 Translations with react-i18next](docs/adr/0005-i18n-with-react-i18next.md)
- [0006 A stateless edge API](docs/adr/0006-stateless-edge-api.md)
- [0007 CSS-only probes with a memory-only Durable Object](docs/adr/0007-css-probes-in-memory-durable-object.md) (superseded by 0011)
- [0008 "Bold" design system with aligned, equal-size grids](docs/adr/0008-bold-design-system.md) (superseded by 0013)
- [0009 A fetch-metadata gate and a per-IP rate limit for the edge API](docs/adr/0009-api-fetch-metadata-gate-and-rate-limit.md)
- [0010 Dependency install scripts are denied unless reviewed](docs/adr/0010-dependency-install-scripts-policy.md)
- [0011 CSS probe hits as static files, read from Resource Timing](docs/adr/0011-css-probe-hits-as-static-files.md)
- [0012 minerva-ui-lib is exempt from the npm release-age cooldown](docs/adr/0012-npm-cooldown-exemption-for-minerva-ui-lib.md)
- [0013 The design comes from minerva-ui-lib, with Tailwind for layout](docs/adr/0013-minerva-ui-lib-design.md)
- [0014 The strictest headers under which every signal still reads the same](docs/adr/0014-strict-security-headers.md)
- [0015 A release for every change to the app, published from its tag](docs/adr/0015-releases-from-a-tag.md)
- [0016 The security headers come from minerva-ui-lib](docs/adr/0016-headers-from-minerva-ui-lib.md)
- [0017 The black and white design of minerva-ui-lib 1.0.0, with a dark mode that follows the system](docs/adr/0017-black-and-white-design-with-a-dark-mode.md)

Planned work is described in the [specs](docs/specs/README.md).

What changed in each version is in the [release notes](docs/releases/).

## Acknowledgements

- [FingerprintJS](https://github.com/fingerprintjs/fingerprintjs) inspired this project. If you work with browser
  fingerprinting, have a look at it and support that project.
- The studies, standards and guides listed in the app's "Further reading" section, which the explanations are
  based on.

## Licence

[MIT](LICENSE)
