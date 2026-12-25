# Working on fingerprint-me

A website that shows visitors what a website can learn about their browser. It keeps none of it. The app is in `src/`, a small Cloudflare Worker for `/api/*` in `edge/`. This file is for agents and people who change it.

## Read only what the task needs

Nothing beyond this file is required up front. Don't read whole folders.

| Task | Read |
| --- | --- |
| Any change | [Tasks and pull requests](docs/guides/tasks-and-pull-requests.md), [commits](docs/guides/commits.md) |
| Feature or fix | [Testing](docs/guides/testing.md): list the cases before you build. [Code structure](docs/guides/code-structure.md) |
| Interface | `node_modules/minerva-ui-lib/docs/agents.md` first, then [the interface rules](docs/guides/code-structure.md#interface) |
| Comments, Markdown | [Documentation](docs/guides/documentation.md) |
| Input, headers, storage, API, dependencies, CI | [Security checklist](docs/guides/security-checklist.md), [threat model](docs/security/threat-model.md) |
| `edge/`, `wrangler.jsonc`, `src/app/config/deployment.config.ts` | [The edge](docs/edge.md) |
| A change to the app, or a release | [Releases](docs/releases/README.md) |
| Reviewing a pull request | [Reviewing](docs/guides/reviewing-pull-requests.md). Change nothing |
| How parts fit together | [Architecture](docs/architecture.md) |
| Updates, deployment, failing checks | [Maintenance](docs/maintenance.md) |
| More than a day of work | Write a [spec](docs/specs/TEMPLATE.md) first |
| Changing an earlier decision | Search `docs/adr/` by file name, then write a new ADR |

## Hard rules

- **Security comes first,** in design, code and tooling. Deny by default, fail closed, and treat all input as untrusted: from people, files, the network, storage and language models.
- **Never weaken, skip or delete a test or check to make it pass.** If one looks wrong, stop and say so. Never use `--no-verify`.
- **The promise to visitors holds:** no reading is stored, logged or sent to a third party. A new outside host needs an ADR, and the page has to name it.
- **Never put a secret** or personal data into code, commits, logs, errors or addresses.
- **Views and components only render.** What they show and do comes from a hook, business rules from a pure service.
- **Use `minerva-ui-lib`** for components, icons and colours. Propose there what is missing.
- **Texts are in English, German and Spanish.** Change all three files in `src/i18n/locales/` together.
- **Never change measurement input,** such as the colours in `canvas-signal.service.ts` or the `fpm-css-probe` classes. It changes the browser ID.
- **Exact versions only.** Ask before you add a dependency, a GitHub Action or an exception in `.npmrc`.
- **Only a change to the app gets a release.** `npm run check:release` says if one is due. Never move or delete a tag.
- **Biome formats the code,** in every commit. Don't format by hand.
- **Never** commit to `main`, force-push or rewrite pushed commits unless asked, or edit files under `.git/`.

## Folders

```
src/<domain>/   <domain>.view.tsx, components/<name>/, hooks/, services/, store/, types/, constants/, ...
src/shared/     used by several domains, never imports one
src/app/        entry, composition root, config
edge/           the Worker, with the same rules
e2e/ scripts/   end-to-end tests, tooling
docs/           guides/, adr/ (decisions), specs/, releases/, security/
```

A test sits next to its file: `foo.service.ts`, `foo.service.test.ts`. A test enforces the structure.

## Workflow

1. Write down what must be true when the task is done. Branch `type/short-topic` from `main`.
2. List happy path, errors, edge cases and hostile input. Write the tests, then build. Commit often.
3. `npm run verify` passes. Code that compiles proves nothing.
4. Open a pull request with a Conventional Commit title, **assigned to whoever asked for the task:** `gh pr create --assignee @me`.
5. Fill in every section of the template. Quote the task word for word, give real output as proof, and write "Not verified" where you have none.
6. Watch the checks until green. **The owner merges**, unless they said otherwise.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The Worker and the interface, locally |
| `npm run verify` | Everything CI runs: versions, release, lint, library setup, unused code, types, tests, build, browser tests |
| `npm test`, `npm run typecheck`, `npm run lint` | One check. One file: `npx vitest run <file>` |
| `npm run e2e` | The browser tests |
| `npm run format` | Formats, and applies safe fixes |

All others are in the [README](README.md#commands). Use them instead of rebuilding what they do, and `gh` for GitHub.
