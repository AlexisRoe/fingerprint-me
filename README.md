# fingerprint-me

A small application to demonstrate fingerprinting technologies: it shows visitors, live and transparently, what
a website can learn about their browser **without cookies, logins or permission prompts**. Nothing is stored or
tracked; only the visitor's own display preferences (the interface language) are kept in their browser.

The interface is available in English (default), German and Spanish and works on phones, tablets and desktops.

Each signal lives in its own folder under `src/signals/` with a collector that takes the browser globals as a
parameter (so it can be tested with fakes) and returns `ok`, `unsupported`, `blocked` or `failed`. The browser ID is
a SHA-256 over the stable signals, computed in the page and never sent anywhere. The page makes two outside
requests, both disclosed in the footer's disclaimer: one to its own edge worker (`/api/info`) and one WebRTC STUN request to
Cloudflare's public server (`stun.cloudflare.com`). Two signals are read by CSS alone: a probe stylesheet from the
worker loads tiny images whose `@supports` and `@media` conditions hold, and a memory-only Durable Object keeps
the hits for at most two minutes ([ADR 0007](docs/decisions/0007-css-probes-in-memory-durable-object.md)).

An experimental, opt-in WebGPU timing test (`src/signals/webgpu-timing/`) shows the newest research vector
(DrawnApart, LockedApart, AtomicIncrement). It runs only on a click, after the browser has been read, for at most
two seconds. It times a small atomic-counter shader at eight contention levels, twice, and compares the runs.
The result never enters the ID or the bits; it feeds one consistency check instead ("does the timing fit the
claimed graphics chip?"), as the concept recommends for noisy timing signals. Nothing is sent.

The behaviour demo (`src/behaviour/`) shows that fingerprinting can measure the person too. It listens only on its
own typing field and pointer area: no page-wide listeners, and nothing is measured before the visitor types or
moves there. It keeps key timings, never which keys, and shows:

- how long keys are held and the gaps between them;
- the pointer's speed and straightness;
- an explained guess whether a person or a script made the input;
- how two attempts compare: similar, never identical.

It stays in memory (its own store, never persisted) and enters the copied report only when the visitor ticks the
box.

For developers and the curious there is a technical layer on the same page:

- every opened signal card has **Technical details** (how the signal is read, what its raw value contains, and
  links to the official specifications in `src/signals/constants/signal-references.constants.ts`) and an **All
  data received** panel with the complete raw value, its SHA-256 and whether it counts towards the ID;
- **Under the hood** (`src/technical/`) explains the reading pipeline, hashing, entropy, the edge worker, reverse
  DNS, the CSS-only probe, the consistency checks and the security model;
- **Further reading**, the last section, lists studies, standards and guides with the day each link was added;
- the footer's build line links its commit hash to the commit on GitHub, and the "Disclaimer" link under it
  opens what the page stores (nothing) and which requests it makes.

### Signals this app cannot read

Fingerprinting vendors also read the network layers below HTTP. On Cloudflare Workers, Cloudflare ends the
TCP, TLS and HTTP connections before the worker runs, so these never reach it:

- **TCP/IP stack (p0f):** initial TTL, window size and scale, MSS, TCP option order, DF bit and IP ID.
- **Raw TLS ClientHello:** the ordered cipher and extension lists, supported groups, EC point formats, ALPN,
  GREASE, ECH and session tickets. Only SHA-1 hashes of the ciphers and extensions are available (shown in the
  TLS signal); JA3 and JA4 need Cloudflare's Enterprise Bot Management.
- **HTTP/2 and HTTP/3 framing:** SETTINGS, WINDOW_UPDATE, pseudo-header order, priorities, HPACK/QPACK and QUIC
  transport parameters. The original header order is lost too.
- **Network type** beyond the built-in list of hosting networks (residential, mobile, VPN): needs a commercial IP
  intelligence database.

`Accept-Encoding` is shown only as echoed, since Cloudflare may rewrite it. Old history leaks (`:visited`
timing, HSTS and favicon cache probes) are left out: browsers have closed or partitioned them, and probing a
visitor's history does not fit a transparent demo.

Production: https://fingerprint-me.mnrv.cc

## Stack

React 19, zustand 5 (persisted to localStorage), i18next + react-i18next, TypeScript 7, Vite 8, Vitest 5 +
Testing Library, Playwright, Biome, self-hosted Archivo and Overpass Mono fonts, deployed on Cloudflare Workers (static assets
plus a small API in `edge/`, run locally with wrangler).

## Setup

Requirements: Node.js 26 (exact version in `.nvmrc`, e.g. `nvm use`) and
[gitleaks](https://github.com/gitleaks/gitleaks) for the pre-commit secret scan (`brew install gitleaks`).

```bash
npm ci               # install from the lockfile (also installs the git hooks)
npm run e2e:install  # download the Playwright browser (once)
npm run dev          # run the app locally: the worker (/api) and the interface's dev server together
```

## Commands

```bash
npm run dev          # worker and interface together: starts dev:edge, waits for it, then dev:interface
npm run dev:interface  # vite dev server only (forwards /api to the worker; 503 with a hint without it)
npm run dev:edge     # build, then run the Cloudflare Worker locally on port 8787 (wrangler dev --env local)
npm run build        # tsc -b && vite build
npm run typecheck    # tsc -b
npm run lint         # biome check
npm run lint:fix     # biome check --write
npm run format       # biome format --write .
npm test             # vitest run
npm run test:watch   # vitest in watch mode
npm run coverage     # vitest with coverage thresholds
npm run e2e          # playwright end-to-end tests against the production build, served by wrangler dev
npm run security     # npm audit + npm audit signatures
npm run check        # lint + typecheck + coverage + build (definition of done)
```

## Project layout

Code is organized by domain, then by kind (see [AGENTS.md](AGENTS.md) and
[ADR 0002](docs/decisions/0002-code-structure-and-documentation.md)):

```
src/
  app/        entry, composition root, config, Trusted Types policy, design tokens
  checks/     consistency checks: what the browser says vs. what the connection shows (VPN, spoofing, bots)
  css-probe/  client and validator of the CSS-only probe (/api/css/<token>/…)
  fingerprint/ the reading of the browser: ID, identifying bits, location, drawing, ID card
  home/       the page sections (hero, how it works, what it means, protection ladder)
  i18n/       translations (locales/*.json), language detection, language switcher
  layout/     header (navigation, language switcher), footer and toast
  report/     "Copy my report" (JSON to the visitor's own clipboard) and "Read again"
  server-info/ client and validator for GET /api/info (what the edge worker sees), one request per reading
  settings/   persisted visitor preferences (store, schema, hook)
  shared/     cross-domain hooks, constants and utilities
  signals/    signal contract, registry, runner, explorer, spec references; one folder per signal (signals/<id>/)
  technical/  the technical view: "Under the hood" and "Further reading"
  test/       test setup and the code-conventions guard
edge/         the Cloudflare Worker: GET /api/info (what the server sees) with reverse DNS, and the CSS probe
              (stylesheet, hits, result) with its memory-only Durable Object
e2e/          Playwright tests
scripts/      development tooling: `npm run dev` (both servers), the dev proxy's error answer and the build
              details shown in the footer (version, commit, build time)
```

## Translations

Texts live in `src/i18n/locales/{en,de,es}.json`; English is the reference. Add or change a key in all three
files: a test fails when keys or `{{placeholders}}` differ.

## Decisions

- [0001 CI and supply-chain pipelines](docs/decisions/0001-ci-and-supply-chain-pipelines.md)
- [0002 Code structure and documentation](docs/decisions/0002-code-structure-and-documentation.md)
- [0003 State in localStorage](docs/decisions/0003-state-in-localstorage.md)
- [0004 Deploy via Cloudflare Workers](docs/decisions/0004-deploy-via-cloudflare-workers.md)
- [0005 Translations with react-i18next](docs/decisions/0005-i18n-with-react-i18next.md)
- [0006 A stateless edge API](docs/decisions/0006-stateless-edge-api.md)
- [0007 CSS-only probes with a memory-only Durable Object](docs/decisions/0007-css-probes-in-memory-durable-object.md)
- [0009 A fetch-metadata gate and a per-IP rate limit for the edge API](docs/decisions/0009-api-fetch-metadata-gate-and-rate-limit.md)

## Security

See [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
