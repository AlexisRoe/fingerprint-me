# Maintenance

Recipes for the work that keeps this repository healthy. After each, run `npm run verify`.

## Update dependencies

Dependabot opens grouped pull requests every week. New versions wait at least seven days, because most malicious releases are found within days.

1. Read the changelog of anything that ships with the app: `dependencies` in `package.json`.
2. Wait for green checks, then merge.
3. Such an update needs no version of its own. The next release names it ([releases](releases/README.md#when)).

By hand: `npm install --save-exact <name>@<version>`. Add `--save-dev` for a tool.

- **`ESTRICTALLOWSCRIPTS`:** a package wants to run code while it is installed. Read the script first, then decide as described in [ADR 0010](adr/0010-dependency-install-scripts-policy.md).
- **A version younger than seven days** is refused. Only the owner can approve an exception, for one installation and named packages ([ADR 0012](adr/0012-npm-cooldown-exemption-for-minerva-ui-lib.md)).
- **A new version of `minerva-ui-lib`** can change how the page looks. Add screenshots, light and dark, and compare the browser ID before and after ([ADR 0013](adr/0013-minerva-ui-lib-design.md), [ADR 0017](adr/0017-black-and-white-design-with-a-dark-mode.md)).

## Update Node.js or npm

`scripts/install/install-scripts-policy.test.ts` fails if these don't fit together.

1. Change `.nvmrc` and `.node-version`. CI reads the first, Cloudflare and other tools can read the second.
2. Change `packageManager` in `package.json` to the npm version that comes with it (`npm -v`).
3. Change the versions in the test. If the oldest supported version rises, also change `engines`.
4. After the merge, look into the newest build log on Cloudflare: does it name the same npm version?

## Update Playwright

1. Merge Dependabot's pull request, or change the exact version of `@playwright/test`.
2. `npm run e2e:install` downloads the browser that belongs to it. CI does the same by itself.

## The site

Cloudflare builds and deploys every push to `main` ([ADR 0004](adr/0004-deploy-via-cloudflare-workers.md)). This repository holds no Cloudflare credentials.

- **Something is broken after a merge:** in the Cloudflare dashboard, go back to an earlier deployment of the Worker. Then revert the commit in a pull request.
- **A part of the page stays empty:** open the browser's console. A message about the Content Security Policy names what was blocked. The bot check of Cloudflare always leaves one there ([the edge](edge.md#settings-in-the-cloudflare-dashboard)).
- **A setting in the dashboard changes:** also change the table in [the edge](edge.md#settings-in-the-cloudflare-dashboard). Nothing else records it.

## A release is broken

Tags are never moved or deleted. Release the next patch version, as described in [releases](releases/README.md#something-is-wrong).

## A check fails without a change

| Check | Likely cause | Do |
| --- | --- | --- |
| `npm audit and signatures` | A new advisory | Update the package. If there is no fix, the owner decides, with an ADR and an end date |
| `Workflow audit (zizmor)` | A newer rule | Fix the workflow. Don't silence the rule |
| `CodeQL` | A newer rule, or a finding in changed code | Fix the code. If it is a false alarm, the owner dismisses it on GitHub with a reason |
| `Playwright` | A measurement that depends on the computer, or a test that does not wait | Download the trace (`gh run download <id>`) and look at the times. Fix the test's waiting, not its limit |
| `Unused code (knip)` | Something lost its last user, or a tool was updated | Delete it. Add an exception to `knip.jsonc` only with a reason |
| `Release when the app changes` | Another pull request released the same version first | Merge `main` and take the next version |

## Rules on GitHub

They exist only in the repository's settings (**Settings → Rules → Rulesets**).

| Ruleset | What it does |
| --- | --- |
| `main` | No direct push, no force push, no deletion. Required checks: `Biome`, `Unused code (knip)`, `TypeScript`, `Vitest with coverage`, `Production build`, `Playwright`, `Title and description`, `Commits follow Conventional Commits`, `No secrets in the commits`, `Release when the app changes`, `Security`. CodeQL findings stop a merge from "high", or if they are errors |
| `release tags: create` | Only the admin role creates `v*` tags |
| `release tags: protect` | Nobody moves or deletes a `v*` tag |

A job that gets a new name needs the new name there too. Otherwise the old one blocks every merge.
