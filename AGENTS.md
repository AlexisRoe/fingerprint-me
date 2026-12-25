# AGENTS.md

This file tells coding agents (Claude Code and others) how to work in this repository. It applies to every
task, whether it is a feature, a fix or a refactor.

## What this is

**Minerva: fingerprint me**: A small application to demonstrate fingerprinting technologies

## Commands

```bash
npm ci             # install from the lockfile
npm run dev        # run the app locally: worker (dev:edge) first, then the interface (dev:interface)
npm run dev:interface  # vite dev server only; /api answers 503 edge_unavailable unless dev:edge runs
npm run dev:edge   # build, then run the Cloudflare Worker locally (wrangler dev --env local, port 8787)
npm run build      # tsc -b && vite build
npm run typecheck  # tsc -b (incremental, both projects)
npm run lint       # biome check
npm run lint:fix   # biome check --write (apply safe fixes and formatting)
npm run format     # biome format --write .
npm test           # vitest run
npm run test:watch # vitest in watch mode
npm run test:changed  # vitest run --changed (only tests affected by uncommitted changes)
npm run coverage   # vitest run --coverage (fails below the thresholds)
npm run e2e:install  # download the Playwright browser (once)
npm run e2e        # playwright end-to-end tests
npm run security   # npm audit + npm audit signatures
npm run check      # lint + typecheck + coverage + build
```

Run a single test: `npx vitest run path/to/file.test.ts`

Always use these commands directly rather than reimplementing what they do, and use `gh` for GitHub
operations (PRs, issues, checks).

## How every task is done

1. **Understand the task.** Write down its acceptance criteria: what must be true when it is done. Note the
   security considerations (see Security by design). These become the tests and the pull request description.
2. **Branch**, then write the tests that prove the acceptance criteria (they fail first), then implement.
3. **Prove it.** Run `npm run check`; it must pass. Done means tests demonstrate that the task works. Files that
   exist or code that compiles prove nothing.
4. **Prepare the release** in the same pull request, but only when the task changes the app: version bump, release
   notes and a draft GitHub release (see the release rule under Git and pull requests).
5. **Commit, push, open a pull request** as described under Git and Pull requests.

## Security by design (non-negotiable)

Security is part of every task from the first design decision, for the architecture, the code **and** the
tooling. **When designing a feature or touching input handling, auth, data access, dependencies, CI or
containers, read [docs/agents/security-checklist.md](docs/agents/security-checklist.md) first.**

- Note the threat model of each feature (data, who can reach it, what an attacker would try) in the PR.
- Least privilege and deny by default, for users, services, tokens, processes and CI jobs.
- All input is untrusted (user, files, env, network, persisted data, LLM output): validate at the boundary
  against an allowlist and reject invalid data.
- No injection: parameterized queries; no string-built SQL, shell, HTML or paths; no `eval`.
- Authorization on the server for every request; every data access scoped to its owner.
- Fail closed; errors never leak internals. Secrets never in code, commits, logs, errors or URLs.
- Pin exact dependency versions, install from the lockfile, justify every new dependency, run the audit.
- Security behaviour gets tests like any other behaviour.

## Code structure and naming

Code is organized **by domain** (the business concept it serves), then **by kind** inside each domain; every
file name says what is inside. Enforced by `src/test/code-conventions.test.ts`
([ADR 0002](docs/decisions/0002-code-structure-and-documentation.md)).

```
src/
  app/                          entry, app.component.tsx (composition root), config/*.config.ts, types/
  <domain>/                     e.g. home/, settings/
    home.view.tsx               route screen at the domain root (+ .view.test.tsx)
    components/<name>/          <name>.component.tsx (+ .component.test.tsx)
    hooks/                      use-<name>.hook.ts: all UI state, orchestration and data access
    services/                   <name>.service.ts: business rules, pure and framework-free
    store/                      <name>.store.ts (zustand) and <name>-store.context.ts
    types/ constants/ schema/ utils/ errors/ fixtures/ clients/ workers/   one kind per folder
    <name>.integration.test.ts  tests across modules
  shared/                       components/, hooks/, store/, types/, utils/, constants/ (never imports a domain)
edge/                           the Cloudflare Worker (`/api/*`), same domain/kind rules, `@edge/*` alias;
                                API types shared with the app live in src/shared/types/api.types.ts
```

- Create a kind folder only when it has files. A test sits next to the file it tests (`foo.ts` <-> `foo.test.ts`).
- **Views and components only render.** They never import `*.service`, `*.store`, `*.context`, `*.schema`,
  `*.client` or `*.worker` modules; what they show and do comes from a hook. Pure UI state (an open menu page)
  may stay in the component. Business rules stay in pure services that hooks call.
- Filenames: lowercase kebab-case plus role suffix; hooks are `use-<something>.hook.ts`. Components and types
  PascalCase, functions camelCase, constants `SCREAMING_SNAKE_CASE`; `<Component>Props`, `Use<Hook>Return`.
- Types live in their domain's `types/*.types.ts` (only a component's own `Props` and a hook's own `Use<Hook>Return`
  stay in their file).
- No magic values: `<domain>/constants/`, `shared/constants/`, or `app/config/*.config.ts` for tunables.
- Dependencies point inward (view/component -> hook -> service -> store); domains use each other only through
  exported functions and types; `shared/` never imports from a domain.
- Direct imports, no `index.ts` barrels, `@/*` alias. Strict TypeScript: no `any`, `import type`, no enums
  (`as const` objects + unions).
- **Formatting is Biome's job, never yours**: run `npm run format`, don't format by hand and don't change the format of
  lines the task doesn't touch. The settings are in `biome.json`: single quotes, semicolons only where needed, 160 columns.

## Testing: proof that the task is done

A task is done when tests prove the code does what the task asked. Name tests after the requirement they prove
(`rejects a transfer above the daily limit`), so the test list reads like the specification. Cover:

1. **The happy path**: the requested behaviour with realistic data.
2. **Every expected error case**, asserting the specific error (type, message or status), not just "it fails".
3. **Edge cases and hostile input**: empty and missing values, boundaries (0, 1, max, max + 1), wrong types,
   malformed formats (dates, JSON, encodings, unicode), oversized input, duplicates, and injection payloads
   (SQL, shell, HTML/script, path traversal) wherever input reaches such a sink.

Test on every level the change needs: **unit** for each function and method with logic, **UI** for what the
user sees and does (query by role and text), **integration** across real boundaries (database, HTTP, files;
real or in-memory implementations instead of mocking the code under test), **end-to-end** for user flows.

- Bugs first get a failing test that reproduces them.
- Mock only the system boundary (network, clock, randomness, third parties); tests are deterministic.
- Never weaken, skip or delete a test to make it pass; if a test looks wrong, say so.

## Test tooling: Vitest

- Vitest + Testing Library + jsdom. Import from `vitest` explicitly.
- Tests are co-located: `foo.test.ts(x)` next to `foo.ts(x)`, 1:1 for every component, hook, service and util.
- Use `it.each` for tables of edge cases and invalid input.
- Query as a user would (`getByRole`, `getByText`); use `userEvent` for interaction.
- Integration tests that cross modules live in `<domain>/<name>.integration.test.ts`; end-to-end tests use
  Playwright in `e2e/`.
- When moving files, also update the string specifiers in `vi.mock("...")` calls; tooling won't.

## Documentation: intention, not implementation

Doc comments explain **what something is for and how to use it**, so a human or AI reviewer can judge whether
the code does what it should without reading it. Examples: [docs/agents/documentation.md](docs/agents/documentation.md).

- Every exported or public type, constant, function, method, hook, component and class states what it
  represents or does and why, when to use it, and its contract: results per situation, errors and when, side
  effects.
- **Every** type and interface (exported or not), **every** property and method signature, every component prop
  and every field of every union variant has its own JSDoc comment. Name inline object types instead of nesting them.
- **Never describe the inner structure** (steps, loops, helper calls) and **never restate the types**; document
  a parameter only when it means more than its type says (unit, format, range, default).
- Non-trivial functions include a usage example. Link `@see <url>` for external libraries.
- Inline comments only explain **why** something non-obvious is done, never what.
- Architectural and tooling decisions get an ADR in `docs/decisions/NNNN-title.md`; keep `README.md` current.

## Design and CSS conventions

For UI work, read node_modules/minerva-ui-lib/docs/agents.md first.

The design comes from `minerva-ui-lib` ([ADR 0013](docs/decisions/0013-minerva-ui-lib-design.md)). Its docs ship
with the package.

- **Use the library's component** for everything it offers, imported from its own path
  (`minerva-ui-lib/components/button`); icons only from `minerva-ui-lib/icons`. If something is missing, propose
  it for the library instead of building a workaround.
- **Tailwind classes are for layout** (grid, flex, spacing, width). `className` on a library component never
  changes its colours, shadows or focus style.
- **Never hardcode** colours, fonts or font sizes: use token classes (`bg-card`, `text-muted-foreground`,
  `text-label`, `border-border`).
- **No colour for a verdict**: words and icons carry the meaning. One primary button per view.
- Own CSS only where classes cannot do it (today: the animation of `fingerprint-drawing`): one
  `<name>.component.css` imported by its component, **BEM** classes prefixed `fpm-`, values from the library's variables.
- Merge conditional classes with the shared `cx` helper; never reimplement `.filter(Boolean).join(" ")`.
- Tests query by role and text; add a `data-testid` only when neither can name the element.

## Git and pull requests

- **One task, one commit**, message per [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):
  `<type>[(scope)][!]: <description>`, optional body (why) and footers. Types: `feat`, `fix`, `build`, `chore`,
  `ci`, `docs`, `perf`, `refactor`, `revert`, `style`, `test`. The description is imperative, lowercase, specific
  (`fix(auth): reject expired refresh tokens`, not `fix: bug`). Breaking changes: `!` and/or a
  `BREAKING CHANGE:` footer. Run `npm run check` before committing.
- Each task on its own branch (`feat/<short-name>`, `fix/<short-name>`); never commit to `main`.
- **After the first commit, push** (`git push -u origin <branch>`) **and open a pull request** against `main`
  with `gh pr create --assignee <login>`, **assigned to the person who requested the task** (see
  [docs/agents/pull-requests.md](docs/agents/pull-requests.md#assignee)); later commits for the task go to the
  same PR.
- **Before opening or updating a PR, read [docs/agents/pull-requests.md](docs/agents/pull-requests.md)**: the
  description must quote the task and list what was implemented, the proof per requirement and how it was verified.
- **Only a change to the app gets a release**: the version bump, release notes in `docs/releases/` and a draft
  GitHub release are then part of the PR. After the merge, only `git tag` the merge commit, push the tag and publish
  the draft (`gh release edit vX.Y.Z --draft=false`), as described in
  [docs/agents/releases.md](docs/agents/releases.md). Documentation, workflows, tests, tool settings and formatting get
  no release and leave the version alone; write "None" and why under Release in the PR.
- **`CHANGELOG.md` gets no new entries**: the release notes replace it. Where `docs/agents/` still asks for an entry, or
  for a release in every PR, these two rules win until [spec 0002](docs/specs/0002-formatting-releases-workflows-docs.md)
  updates it.
- Git hooks and the PR checks enforce this; never bypass them with `--no-verify`.
- Never force-push, rebase or amend pushed commits unless asked; never edit files under `.git/`.
