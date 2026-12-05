# fingerprint-me

A small application to demonstrate fingerprinting technologies: it shows visitors, live and transparently, what
a website can learn about their browser **without cookies, logins or permission prompts**. Nothing is stored or
tracked; only the visitor's own display preferences are kept in their browser.

Production: https://fingerprint-me.mnrv.cc

## Stack

React 19, zustand 5 (persisted to localStorage), TypeScript 7, Vite 8, Vitest 5 + Testing Library,
Playwright, Biome, deployed as static assets on Cloudflare Workers.

## Setup

Requirements: Node.js 26 (exact version in `.nvmrc`, e.g. `nvm use`) and
[gitleaks](https://github.com/gitleaks/gitleaks) for the pre-commit secret scan (`brew install gitleaks`).

```bash
npm ci               # install from the lockfile (also installs the git hooks)
npm run e2e:install  # download the Playwright browser (once)
npm run dev          # start the dev server
```

## Commands

```bash
npm run dev          # vite dev server
npm run build        # tsc -b && vite build
npm run typecheck    # tsc -b
npm run lint         # biome check
npm run lint:fix     # biome check --write
npm run format       # biome format --write .
npm test             # vitest run
npm run test:watch   # vitest in watch mode
npm run coverage     # vitest with coverage thresholds
npm run e2e          # playwright end-to-end tests against the production build
npm run security     # npm audit + npm audit signatures
npm run check        # lint + typecheck + coverage + build (definition of done)
```

## Project layout

Code is organized by domain, then by kind (see [AGENTS.md](AGENTS.md) and
[ADR 0002](docs/decisions/0002-code-structure-and-documentation.md)):

```
src/
  app/        entry, composition root, config, Trusted Types policy, design tokens
  home/       start screen
  settings/   persisted visitor preferences (store, schema, hook)
  shared/     cross-domain utilities
  test/       test setup and the code-conventions guard
e2e/          Playwright tests
```

## Decisions

- [0001 CI and supply-chain pipelines](docs/decisions/0001-ci-and-supply-chain-pipelines.md)
- [0002 Code structure and documentation](docs/decisions/0002-code-structure-and-documentation.md)
- [0003 State in localStorage](docs/decisions/0003-state-in-localstorage.md)
- [0004 Deploy via Cloudflare Workers](docs/decisions/0004-deploy-via-cloudflare-workers.md)

## Security

See [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
