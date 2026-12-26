# Spec 0004: Adopt the new library version

| | |
| --- | --- |
| **Status** | Implemented on 2026-12-25 with `minerva-ui-lib` 0.10.1. The optional icons followed on 2026-12-26 with 1.0.0: redrawn from the library's app tile, not with its command |
| **Owner** | AlexisRoe |
| **Created** | 2026-12-25 |
| **Related** | [Overview](README.md), needs [0001](0001-quick-fixes-and-strict-headers.md), step 1 of [0002](0002-formatting-releases-workflows-docs.md), and the release of [0003](0003-library-header-profiles.md) |

## 1. Summary

Take the headers, Vite settings and lint rules from the library instead of keeping own copies. Visitors get the same
headers and the same readings as after spec 0001.

## 2. Requirements

| ID | Priority | Requirement | Proof |
| --- | --- | --- | --- |
| R1 | Must | The `_headers` file of the build has the same rules and values as `public/_headers` had. The order may differ | A test compares it with a saved copy |
| R2 | Must | Same browser ID and same signals as before | Comparison of two readings, as in 0001 |
| R3 | Must | The development server sends the headers too, and hot reload works | `npm run dev`, no violation in the console |
| R4 | Must | No source map is published | The build folder and the live site |
| R5 | Must | `biome.json` extends the library's preset, and nothing in it weakens a rule | `npm run lint`, `doctor` |
| R6 | Must | `minerva-ui-lib doctor` passes and runs in CI | CI run |
| R7 | Must | The end-to-end tests pass unchanged | CI run |

## 3. Steps

### Step 1: Headers and Vite (R1 to R4, R7)

1. Raise `minerva-ui-lib`. Save today's `_headers` as the expected value of a test.
2. `vite.config.ts` uses `defineMinervaConfig` with `profile: 'self-contained'`, `trustedTypes: ['default']` and the rules
   for `Accept-CH` and caching. Its `overrides` keep the `@` alias, the build stamp, the `/api` proxy and the plugin for
   the meta tag.
3. The meta tag takes its policy from the library's `contentSecurityPolicy()`, without `frame-ancestors`, which a meta tag
   cannot carry.
4. Delete `public/_headers` and the list of directives in `deployment.config.ts`. `PRODUCTION_DOMAIN` stays.
5. Rewrite `deployment.config.test.ts` to test the built file. No check may get weaker.
6. The API's own headers in `edge/` stay. A test keeps its HSTS value equal to the library's.
7. Add `dist-headers/` to `.gitignore`.
8. ADR [0016](../adr/0016-headers-from-minerva-ui-lib.md): the library owns the headers. It replaces the point "The Content Security Policy does not change" of ADR
   0013.
9. Update [docs/edge.md](../edge.md).

**Check first:** the development server under Trusted Types. Tried on 2026-12-25: hot reload works, see ADR 0016. The app's policy accepts only
`/assets/*.js`, and Vite serves other paths. If hot reload fails, solve it in the library's development mode, not in the
app.

This step changes the deployed app, so it gets a release (patch).

### Step 2: Lint rules and doctor (R5, R6)

1. `biome.json` extends `minerva-ui-lib/biome`. Its own format settings go, because the preset has them. `noEnum` stays.
2. What the preset still reports is solved in settings or tests. If something needs a change in the app's code, it stops
   there and becomes a question to the owner.
3. `npx --no minerva-ui-lib doctor` runs in the `Biome` job.

No release.

### Optional

The app icons from the library's command, once it keeps the manifest settings. Only if the icons look the same.

## 4. What stays in the app, and why

| Part | Reason |
| --- | --- |
| Language detection, settings store, Trusted Types policy | Application logic |
| `UntrustedText` only where it is used today | Changes what visitors see |
| `useMediaQuery`, `cx` | Small, and the library does not export its own |
| Edge code | Belongs to this app |
| Component tests in jsdom | They work, and the end-to-end tests cover the browser |

## 5. Risks

| Risk | What helps |
| --- | --- |
| The headers get lost, because they are now made by the build | The test on the built file, `e2e/api.spec.ts`, and a `curl` on the live site after the merge |
| A library update changes the headers | The saved copy makes every change visible in the pull request |

**How to undo it:** revert the pull request. The old `public/_headers` comes back.
