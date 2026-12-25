# Spec 0003: Header profiles and shared parts in the library

| | |
| --- | --- |
| **Status** | Draft |
| **Owner** | AlexisRoe |
| **Created** | 2026-12-25 |
| **Repository** | [minerva-ui-lib](https://github.com/AlexisRoe/minerva-ui-lib). Copy this file to its `docs/specs/` when the work starts, and follow its `AGENTS.md` |
| **Related** | [Overview](README.md), [0001](0001-quick-fixes-and-strict-headers.md), [0004](0004-adopt-the-library.md) |

## 1. Summary

Give the library a header profile for sites that need nothing from outside, and output for Cloudflare. Then this app and
later ones can take their headers from one place without getting weaker ones. Also move over the few parts of this app
that others need.

## 2. Problem

- **One policy has to fit every app.** `app` allows `data:` images, forms and any Trusted Types policy name. A site that
  needs none of these should not allow them.
- **No output for Cloudflare.** The build writes JSON, nginx and Caddy. This app and the library's own Storybook each
  maintain a `_headers` file by hand.
- **`createAppStore` trusts what it finds in the browser's storage.** A wrong value is accepted, and full storage raises
  an error. Tested with 0.9.0.
- **The lint rule against secrets reports too much.** In this app it finds only false alarms.

## 3. The profiles

| | `app` (default) | `self-contained` (new) | `outlook-addin` |
| --- | --- | --- | --- |
| **For** | Applications with sign-in, forms and an API | Sites that load nothing from elsewhere | Task panes in Outlook |
| `default-src` | `'none'` | `'none'` | `'none'` |
| `img-src` | `'self' data:` and `imgSrc` | `'self'` | as `app` |
| `connect-src` | `'self'` and `connectSrc` | `'self'` | as `app` |
| `form-action` | `'self'` | `'none'` | as `app` |
| `worker-src` | falls back to `'self'` | `'none'` | as `app` |
| `trusted-types` | as today, or the names in `trustedTypes` | `'none'`, or the names in `trustedTypes` | none |
| `Permissions-Policy` | as today | The 45 features of [0001](0001-quick-fixes-and-strict-headers.md#4-the-strict-headers) | as `app` |
| `Origin-Agent-Cluster`, `X-Permitted-Cross-Domain-Policies` | no | yes | no |

- **`self-contained` cannot be widened.** With `connectSrc`, `imgSrc` or `frameAncestors` the configuration throws and
  names the profile `app`.
- **`app` and `outlook-addin` do not change,** so no existing app breaks.

## 4. Requirements

| ID | Priority | Requirement | Proof |
| --- | --- | --- | --- |
| R1 | Must | `profile: 'self-contained'` gives exactly the headers above | Unit test with the full text |
| R2 | Must | Extra origins in that profile throw | Unit tests |
| R3 | Must | `trustedTypes` accepts names of letters, digits and `-#=_/@.%`. `*`, quotes, spaces and `'allow-duplicates'` throw | Unit tests with hostile names |
| R4 | Must | `toCloudflare(headers, rules)` writes a `_headers` file. Rules for a path can add headers, but not repeat a security header | Unit tests; the file works in `wrangler dev` |
| R5 | Must | A line over 2,000 characters, more than 100 rules, or a line break in a value throws | Unit tests |
| R6 | Must | `defineMinervaConfig({ cloudflare: { rules } })` writes `_headers` into the build folder, and `.assetsignore` with `*.map` | Build of a test app |
| R7 | Must | The build stops when `public/_headers` exists as well | Test |
| R8 | Must | A rule with a long lifetime for `/assets/*` gives a warning that says why | Test |
| R9 | Must | `persist.validate` decides about stored values. Without a valid value, the first state stays | Unit tests with wrong types, extra keys and broken JSON |
| R10 | Must | Full or blocked storage never raises an error. The change still applies | Unit tests |
| R11 | Must | The Biome preset does not report test files, and reports none of the known false alarms | Test files in the preset's own tests |
| R12 | Must | Keys in a known format, such as GitHub and AWS, are still reported | The same tests |
| R13 | Should | CI scans the commits for secrets | Workflow run |
| R14 | Should | The documentation has a page about Cloudflare | Review |
| R15 | Could | The icon command keeps `display`, `description`, `start_url` and `scope` of the manifest | Unit test |

## 5. Interfaces

```ts
// vite.config.ts of this app, later
defineMinervaConfig({
  profile: 'self-contained',
  trustedTypes: ['default'],
  cloudflare: {
    rules: {
      '/*': { 'Accept-CH': 'Sec-CH-UA-Full-Version-List, …' },
      '/index.html': { 'Cache-Control': 'no-cache' },
      '/css-probe/*': { 'Cache-Control': 'no-store' },
    },
  },
})
```

```ts
// src/headers/index.ts
export type HeaderProfile = 'app' | 'self-contained' | 'outlook-addin'
export type CloudflareRules = Readonly<Record<string, Readonly<Record<string, string>>>>
export function toCloudflare(headers: Readonly<Record<string, string>>, rules?: CloudflareRules): string
```

```ts
// createAppStore
persist: {
  keys: ['settings'],
  version: 2,
  // Returns the values to keep, or undefined to start fresh.
  validate: (stored: unknown) => Partial<T> | undefined,
}
```

**`.assetsignore`** is needed because the preset writes hidden source maps. In this app that is a 4 MB file that Cloudflare
would publish.

**Biome preset:** its own `overrides` switch `noSecrets` and `noRestrictedGlobals` off for `*.test.*`, `*.spec.*`,
`fixtures/` and `test/`, and `entropyThreshold` goes to 90. In this app that leaves no false alarm. `doctor` needs no
change, because it reads only the settings of the app.

## 6. Steps

| Step | Pull request | Covers |
| --- | --- | --- |
| 1 | `feat(headers): add the self-contained profile`, with an ADR on profiles | R1, R2, R3 |
| 2 | `feat(headers): write headers for Cloudflare`. The Storybook uses it too. The new docs page takes over what is general in [docs/edge.md](../edge.md) | R4 to R8, R14 |
| 3 | `feat(store): check stored values and survive full storage` | R9, R10 |
| 4 | `fix(biome): stop false alarms about secrets` | R11, R12 |
| 5 | `ci: scan commits for secrets`, and corrections: the README's status line and "planned" for npm, `check-pinned.mjs` accepts `$/` | R13 |

Then a release, 0.10.0. R15 joins it if there is time.

`doctor` needs nothing new: it recognises the headers once an app uses `defineMinervaConfig`.

## 7. Security

| Threat | Control |
| --- | --- |
| A rule or policy name adds a header or directive of its own | Allowlist for characters, no line breaks |
| An app rule weakens a header without anyone noticing | Repeating a security header throws |
| Someone picks the wrong profile | The docs name who each profile is for. Widening the strict one fails |
| Manipulated browser storage | `validate`, and only listed keys come back |
| A higher threshold misses a secret | Known formats stay covered. The commit scan is the second line |

## 8. Not part of this

- **A language switcher.** This app would not use it, because its logic does not change. Take it up when another app
  needs one.
- **App structure guide.** Worth a separate discussion with a second app as an example.
- **Edge code.** Gates, rate limit and DNS lookup stay here.
