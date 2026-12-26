# Architecture

How the parts fit together. The overview with the diagram is in the [README](../README.md#architecture), and what runs on Cloudflare in [the edge](edge.md). The reasons are in the [decision records](adr/).

## Folders

Code is organized by domain, then by kind. The rules for new files are in [code structure](guides/code-structure.md).

```
src/
  app/         entry, composition root, config, Trusted Types policy, style sheet entry
  behaviour/   the opt-in behaviour demo (typing and pointer dynamics)
  checks/      consistency checks: what the browser says vs. what the connection shows (VPN, spoofing, bots)
  css-probe/   client of the CSS-only probe: stylesheet, hidden elements, hits read from Resource Timing
  fingerprint/ the reading of the browser: ID, identifying bits, location, drawing, ID card, loading overlay
  home/        the page sections (hero, how it works, what it means, protection ladder)
  i18n/        translations (locales/*.json), language detection, language switcher
  layout/      header (navigation, language switcher), footer with links to every section, build line and disclaimer
  report/      "Download report" and "Copy my report" (JSON for the visitor only), and "Read again"
  server-info/ client and validator for GET /api/info, one request per reading
  settings/    persisted visitor preferences (store, schema, hook)
  shared/      cross-domain constants, types and utilities (never imports a domain)
  signals/     signal contract, registry, runner, explorer, spec references; one folder per signal
  technical/   the technical view: "Under the hood" and "Further reading"
  test/        test setup and the code-conventions guard
edge/          the Cloudflare Worker: router, GET /api/info with reverse DNS, and the CSS probe stylesheet
e2e/           Playwright end-to-end tests
scripts/       tooling: `npm run dev` and the checks for releases, pull requests, links,
               fixed versions, install scripts, git hooks and workflows
docs/          this document, the edge, guides, decisions (adr/), specs, release notes and the threat model
```

**Stack:** React 19, zustand 5, i18next + react-i18next, TypeScript 7, Vite 8, Vitest 5 + Testing Library,
Playwright, Biome, [minerva-ui-lib](https://github.com/AlexisRoe/minerva-ui-lib) (components, design tokens and
self-hosted fonts) with Tailwind CSS 4 for layout, Cloudflare Workers (static assets and API, run
locally with wrangler).

## From the visit to the ID

`src/app/main.tsx` creates the stores and the translations and renders `App`. A loading overlay covers the page
until the first reading is shown. `useFingerprint` starts the reading once, and again on "Read again":

```mermaid
sequenceDiagram
  autonumber
  participant Main as main.tsx
  participant Hook as useFingerprint (hook)
  participant Store as fingerprint store
  participant Runner as collectSignals (service)
  participant Collector as signal collectors
  participant Edge as edge worker (/api)
  participant Checks as useChecks / runChecks

  Main->>Hook: render App, first mount
  Hook->>Store: startReading()
  Hook->>Runner: collectSignals(definitions, 3 s timeout, context)
  par in parallel
    Runner->>Collector: collect(context) per signal
    Collector->>Edge: GET /api/info (once, shared by server signals)
    Edge-->>Collector: IP, reverse DNS, location, network, TLS, headers
    Collector->>Edge: probe stylesheet
    Edge-->>Collector: @supports and @media rules
    Note over Collector: the browser loads the static image of each rule that holds;<br/>the page reads which ones loaded from Resource Timing
  end
  Runner->>Collector: GPU signals last, one at a time
  Runner->>Runner: SHA-256 of each ok value
  Runner-->>Hook: results (ok, unsupported, blocked or failed)
  Hook->>Hook: computeFingerprintId (SHA-256 over stable hashes)
  Hook->>Store: finishReading(results, id, serverInfo)
  Store-->>Checks: results and serverInfo
  Checks-->>Hook: consistent, mismatch or not checked per check
  Note over Hook,Checks: views render the ID card, bits, explorer and checks from the hooks
```

Each collector takes the browser globals as a parameter, so it can be tested with fakes. A collector that throws
or takes longer than its timeout is marked `failed` without affecting the others. Without Web Crypto (an
insecure context) the readings still show, but there is no ID.
