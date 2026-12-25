# Spec 0002: Formatting, releases, workflows and documentation

| | |
| --- | --- |
| **Status** | In progress. Steps 1 to 4 and the move of the documents (step 5) are implemented |
| **Owner** | AlexisRoe |
| **Created** | 2026-12-25 |
| **Related** | [Overview](README.md), needs step 1 of [0001](0001-quick-fixes-and-strict-headers.md) |

## 1. Summary

Take over how the library works: its formatting, releases from a tag, stronger checks, and the structure of its
documentation. npm stays. The built app does not change.

## 2. Requirements

| ID | Priority | Requirement | Proof |
| --- | --- | --- | --- |
| R1 | Must | The code has the library's format: single quotes, semicolons only where needed, 160 columns | `npm run lint` |
| R2 | Must | Biome formats every commit by itself. Nobody has to think of it | Commit a badly formatted file: the commit contains the formatted one |
| R3 | Must | A pull request that changes the app needs a new version with notes. Any other must not raise the version | Tests for the rule, with one case for each kind of file |
| R4 | Must | Pushing the tag `vX.Y.Z` publishes the notes as the GitHub release | The first release after this spec |
| R5 | Must | `CHANGELOG.md` is gone, and nothing refers to it except old release notes | `git grep CHANGELOG` |
| R6 | Must | The title of a pull request is checked, and an empty section fails | Tests taken over from the library |
| R7 | Must | One check named `Security` stands for all security jobs | Workflow run |
| R8 | Must | Every dependency, action and runner has a fixed version | `check:pinned` in CI |
| R9 | Must | `AGENTS.md` has at most 80 lines and leads to the guide for each task | Line count, review |
| R10 | Must | No link in the documentation is broken after the move | Link check in the tests |
| R11 | Should | CI finds unused code and accessibility problems | `knip` and axe in CI |

## 3. Steps

### Step 1: Formatting (R1, R2)

Tried on 25 December 2026: Biome changed 393 files by itself, all 1,623 tests passed, and the built JavaScript was
identical apart from the build stamp.

1. **Commit 1, by hand:** the format settings in `biome.json` (line width 160, single quotes for JavaScript and CSS,
   semicolons as needed), `.editorconfig`, and the format rule in `AGENTS.md`.
2. **Commit 2, by command only:** `npm run format`. The pull request says so and contains no other change in those files.
3. **Commit 3:** `.husky/pre-commit` runs `biome check --write --staged` and then `git update-index --again`, instead of
   only checking. A file that is staged in part gets staged whole; the hook's comment says so.
4. **Script names as in the library:** `lint` checks, `format` runs `biome check --write .`. `lint:fix` is dropped.
5. **After the merge:** add the commit to `.git-blame-ignore-revs`, so that `git blame` skips it.

Merge this when no other pull request is open. It conflicts with all of them.

The Claude hook `.claude/hooks/format-edited-file.sh` already formats edited files. Remove its Python and Rust parts.

### Step 2: Releases (R3, R4, R5)

**When a release is due.** `scripts/release/check-release.ts` compares the branch with `main`:

| Changed | Release |
| --- | --- |
| `src/`, `edge/`, `public/`, `index.html`, `vite.config.ts`, `wrangler.jsonc`, or `dependencies` in `package.json` | Yes |
| Only tests, fixtures or `src/test/` within these | No |
| Anything else: `docs/`, `.github/`, `e2e/`, `scripts/`, tool settings, `devDependencies` | No |
| Title starts with `style:` or `test:`, or only comments changed (title `docs:`) | No |
| Author is Dependabot | Not required. The next release names the update |

It fails when a release is due and the version is the same, when the version went up without a reason, and when the notes
are missing or have an empty section.

**How a release happens**

1. The pull request raises the version and adds `docs/releases/vX.Y.Z.md`, from the new `docs/releases/TEMPLATE.md`.
2. After the merge, the tag `vX.Y.Z` is pushed on the commit on `main`.
3. `.github/workflows/release.yml` checks that the tag is on `main` and matches the version, then publishes the notes. It
   is the library's workflow without the npm and tarball parts. Only the job that publishes may write.

**Drop:** `CHANGELOG.md` (all versions have release notes), draft releases, and every rule about them in `AGENTS.md`,
`README.md`, `docs/agents/` and the pull request template.

**Owner, before the merge:** add the two tag rules the library has. Only the admin role may create `v*` tags, and nobody
may move or delete one.

The deployment stays independent of the tag: Cloudflare deploys every push to `main`.

### Step 3: Pull request checks (R6)

- Copy `check-pr.ts`, `lib/markdown-sections.ts` and their tests from the library to `scripts/pull-request/`.
- Take the library's pull request template. Adapt "for people who use the library" to visitors of the site, and replace
  stories and grounds with screenshots in both languages and at 320px.
- `pr-checks.yml`: `Title and description` replaces `Description has the required sections`. The commit check stays,
  because a pull request with a single commit uses that commit's title.
- Add the issue templates, and list the critical paths in `CODEOWNERS`: `.github/`, `edge/`, `public/_headers`,
  `wrangler.jsonc`, `.npmrc`, `package.json`.
- **Owner:** exchange the name in the required checks.

### Step 4: Security workflow (R7, R8)

| Job | Change |
| --- | --- |
| CodeQL | Moves into `security.yml`, also scans the workflows, uses `security-extended` |
| Dependency review | Fails from `moderate`, also for development dependencies. Keeps its comment |
| zizmor | `collect: all`, strict |
| Audit and signatures | Stays. `check:pinned` joins it |
| Secret scan | Stays |
| `Security` | New: fails when any job above failed. As in the library |

- Runs every night, not weekly. A new push cancels only runs of the same pull request.
- `ubuntu-24.04` instead of `ubuntu-latest` in all workflows, `permissions: {}` at the top of each.
- Copy `check-pinned.mjs` and let it accept local actions written as `$/`.
- New findings are fixed only if that does not change the app's behaviour. Others become issues.
- **Owner:** require `Security` instead of `Dependency review`, `npm audit and signatures`, `Workflow audit (zizmor)` and
  `analyze`.

### Step 5: Documentation (R9, R10)

| Now | Then |
| --- | --- |
| `AGENTS.md`, 182 lines | Hard rules, workflow, commands, and a table from task to guide |
| `docs/decisions/` | `docs/adr/`, same numbers, plus the library's template for new ones |
| `docs/agents/pull-requests.md` | `docs/guides/tasks-and-pull-requests.md`, `docs/guides/commits.md` |
| `docs/agents/releases.md` | `docs/releases/README.md` |
| `docs/agents/security-checklist.md`, `documentation.md` | `docs/guides/`, same names |
| Structure and testing in `AGENTS.md` | `docs/guides/code-structure.md`, `docs/guides/testing.md` |
| Architecture and code flow in `README.md` | `docs/architecture.md`. One diagram and the link to `docs/edge.md` stay |
| Threats in `SECURITY.md` and five ADRs | `docs/security/threat-model.md`. The reporting rules stay in `SECURITY.md` |
| `MIGRATION.md` | Deleted. Lasting facts go to ADR 0013 as a note |
| New | `docs/guides/reviewing-pull-requests.md`, `docs/maintenance.md`, `docs/specs/TEMPLATE.md` |

- **Stays in `AGENTS.md`,** because every session needs it: security comes first, no change to a test to make it pass, no
  `--no-verify`, the folder structure in short, the release rule.
- **Rules that follow the library:** commit often and squash, branches named `type/short-topic`, the owner merges.
- **Not copied:** the library's component and design guides. They come with the package.
- Accepted decision records are not rewritten. Only their links change.
- 14 files refer to the old folders. A new test checks all relative links in the Markdown files.

Two pull requests if one gets too large: first the move, then the new guides.

### Step 6: Commands and extra checks (R11)

- `verify` replaces `check` as the command that runs everything, as in the library.
- `knip` with its own settings. Unused files and exports are removed only if the built JavaScript stays the same.
- `@axe-core/playwright` in `e2e/`, for the page in all three languages and with an open card. Findings that need a
  change in a component become issues.
- The library's TypeScript presets for `tsconfig.app.json` and `tsconfig.node.json`. `exactOptionalPropertyTypes` stays
  off, because it would need a change in `version-signal.service.ts`.

## 4. Security

- **The release workflow can write to the repository.** The tag rules come first. The writing job runs no code from the
  repository.
- **Title and description are untrusted.** They reach scripts as environment variables, never as part of a command.
- **New development dependencies:** `knip` and `@axe-core/playwright`, pinned, without install scripts, or with a denied
  entry in `allowScripts`.

## 5. Not part of this

pnpm, the library's browser tests for components, and any change in `src/` or `edge/` beyond formatting and comments.
