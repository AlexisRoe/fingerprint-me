# 0001: Separate CI and security pipelines, supply-chain hardening

- Status: accepted
- Date: 2026-12-05

## Context

The repository started with one `CI` workflow running `npm run check` as a single job: a failure only showed
"CI" as red, nothing re-checked `main` when an advisory appeared without a code change, and the workflow files
were never audited. The sibling project e-ink-sudoko already solved this (its ADR 0005); this decision adopts
the same pipeline so both apps are operated the same way.

## Decision

Each concern gets its own workflow, so every check is a separate status that can be required on its own:

| Workflow                    | Jobs                                                                                               | Runs on                               |
| --------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `lint.yml` (Lint)           | Biome, TypeScript                                                                                  | PRs, pushes to `main`                 |
| `test.yml` (Test)           | Vitest with coverage thresholds                                                                    | PRs, pushes to `main`                 |
| `build.yml` (Build)         | Production build, then Playwright against exactly that build                                       | PRs, pushes to `main`                 |
| `security.yml` (Security)   | Dependency review (PRs), `npm audit` + `npm audit signatures`, gitleaks full history, zizmor audit | PRs, pushes to `main`, weekly, manual |
| `codeql.yml` (CodeQL)       | Static analysis of JavaScript/TypeScript                                                           | PRs, pushes to `main`, weekly         |
| `pr-checks.yml` (PR checks) | PR description sections, commitlint over the PR's commits, gitleaks over the PR's commits          | PRs                                   |

- Actions are pinned to commit SHAs; workflows default to `permissions: contents: read`, checkouts use
  `persist-credentials: false`, and a job gets write scopes only when its action needs them.
- Every job that runs npm scripts sets up through `.github/actions/setup` (Node.js from `.nvmrc`, cached
  `node_modules` keyed on the lockfile, `npm ci` on a miss). The audit job always installs fresh.
- Dependabot proposes npm and GitHub Actions updates weekly with a 7-day cooldown; `vitest` + `@vitest/*` and
  `react` + `react-dom` + types are grouped so they always move together.
- `.npmrc`: `save-exact`, `engine-strict`, `audit`, `package-lock` and `min-release-age=7` (npm only resolves
  versions published at least 7 days ago). `npm audit signatures` runs with `--min-release-age=0` because it
  verifies already-locked versions. `strict-allow-scripts` fails an install on any dependency install script
  without a reviewed decision ([ADR 0010](0010-dependency-install-scripts-policy.md)).
- Local hooks (husky): `pre-commit` runs gitleaks on the staged changes and `biome check --staged`;
  `commit-msg` runs commitlint (Conventional Commits 1.0.0).
- Node.js 26 (exact version in `.nvmrc`), TypeScript 7, Vite 8, Vitest 5, React 19, zustand 5; all
  dependency versions are copied from e-ink-sudoko, where they already passed review and the cooldown.
- `.github/CODEOWNERS` assigns every file to the maintainer.

## Consequences

- Six workflows install dependencies separately; the `node_modules` cache keeps that short, and a failing check
  names its concern directly.
- Advisories and leaked secrets on `main` surface weekly without waiting for a pull request.
- The required status checks of the `main` ruleset must be set up once in the GitHub settings; a renamed job
  must be renamed there too.
