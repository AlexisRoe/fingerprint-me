# 0010: Dependency install scripts are denied unless reviewed

- Status: accepted
- Date: 2026-12-07
- Extends: [0001](0001-ci-and-supply-chain-pipelines.md)

## Context

An npm package can run code on the machine that installs it (`preinstall`, `install`, `postinstall`, and
`prepare` for git dependencies). That is the usual entry point of supply-chain attacks: a compromised or
typosquatted dependency runs before anyone has imported it, on developer machines and in CI.

npm 11 (the version that ships with the Node.js in `.nvmrc`, locally and in CI) already blocks dependency
install scripts by default. It only warned that three packages had no decision yet (issue #36):

| Package                | Pulled in by        | Script                                                 |
| ---------------------- | ------------------- | ------------------------------------------------------ |
| `esbuild@0.28.2`       | wrangler            | `postinstall: node install.js`                         |
| `workerd@1.20261201.1` | wrangler            | `postinstall: node install.js`                         |
| `fsevents@2.3.3`       | vite/chokidar, macOS | inferred `install: node-gyp rebuild` (`binding.gyp`) |

What the scripts do:

- **esbuild** and **workerd**: check the native binary from the platform's optional dependency
  (`@esbuild/<platform>`, `@cloudflare/workerd-<platform>`), replace the package's JavaScript launcher with it
  to start a little faster, and download the binary from the registry when the optional dependency is
  missing. `npm ci` installs the optional dependency from the lockfile, and the launcher finds it at runtime,
  so nothing breaks without the script.
- **fsevents**: rebuilds the native file watcher from source. The package ships a prebuilt `fsevents.node`,
  so the rebuild is not needed.

## Decision

- **Deny all three** in `package.json#allowScripts` (`false` entries, written with
  `npm install-scripts deny`).
- **`strict-allow-scripts=true` in `.npmrc`**: an install fails (`ESTRICTALLOWSCRIPTS`) on any dependency
  install script without a decision, instead of only warning. A new dependency with an install script can't
  slip in unnoticed.
- **Approvals are pinned** to the reviewed version (`name@x.y.z`, the default of
  `npm install-scripts approve`), so a later release of the same package needs a new review. Name-only
  approvals, ranges and `||` lists are not allowed. Denials may stay name-only.
- `scripts/install/install-scripts-policy.ts` holds these rules and the list of reviewed decisions; its test
  checks the repository's `.npmrc` and `package.json` against them on every `npm run check`. The project's own
  lifecycle scripts (`prepare` installs the husky hooks) are not dependency scripts and still run.

### Reviewing a new install script

1. `npm ci` (or `npm install`) fails and lists the package, or run `npm install-scripts ls`.
2. Read the script in `node_modules/<pkg>/package.json` and the file it runs. Check whether the package
   works without it (most native packages ship prebuilt binaries as optional dependencies).
3. Record the decision: `npm install-scripts deny <pkg>` or, only if it is needed,
   `npm install-scripts approve <pkg>` (pinned). Add it to `REVIEWED_INSTALL_SCRIPTS` and to the table above,
   with the reason.
4. `npm install-scripts prune` removes decisions for packages that are gone.

## Alternatives

- **`@lavamoat/allow-scripts`** (`ignore-scripts=true`, an allowlist in `package.json#lavamoat`, and running
  `allow-scripts` after every install). It works with any package manager and npm version, but here it would
  duplicate what npm already does, add a dependency to trust, and add a step after every `npm ci`.
- **LavaMoat runtime sandboxing** (SES compartments with a per-package policy for globals and Node built-ins)
  also guards against malicious code at import and build time. Not adopted: it has no Vite/rolldown
  integration, and its policies need a review on every dependency update.
- **`ignore-scripts=true`**: blunter. It also skips the project's own `prepare` and gives no per-package
  record of what was reviewed.

## Consequences

- No install script from a dependency runs anywhere, and the install warning is gone.
- A dependency update that adds an install script fails `npm ci` until someone reviews it. CI runs a fresh
  `npm ci` in the audit job on every pull request, and in the other jobs whenever the lockfile changes.
- esbuild and workerd start through their JavaScript launcher (a few milliseconds per start).
- Installing with `--no-optional` / `--omit=optional` would leave esbuild and workerd without a binary, and
  their scripts would no longer download one. Don't install that way.
- Older npm versions don't know `allowScripts` or `strict-allow-scripts` and would run the scripts. Install
  with the Node.js from `.nvmrc` (npm 11.21.3), as CI does.
