# Spec 0001: Quick fixes and strict headers

| | |
| --- | --- |
| **Status** | Implemented on 2026-12-25. The owner keeps Network Error Logging on; the site's documentation mentions it |
| **Owner** | AlexisRoe |
| **Created** | 2026-12-25 |
| **Related** | [Overview](README.md), [The edge](../edge.md), ADRs [0004](../decisions/0004-deploy-via-cloudflare-workers.md), [0009](../decisions/0009-api-fetch-metadata-gate-and-rate-limit.md), [0010](../decisions/0010-dependency-install-scripts-policy.md) |

## 1. Summary

Fix the security gaps that do not need the library, and send the strictest headers under which every signal still reads
the same. The application code does not change.

## 2. Problem

- **A missing script file is cached for a year.** `/assets/<missing>.js` returns the index page with
  `max-age=31536000, immutable`. A visitor who loads the page during a deployment can keep a broken page.
- **Cloudflare probably builds with npm 10.9.2.** That is its default, and `package.json` names no other version. npm
  before 11.17 ignores the rules that block install scripts ([ADR 0010](../decisions/0010-dependency-install-scripts-policy.md)).
- **Nothing has to pass before a merge to `main`,** and every push to `main` is deployed.
- **Dependabot's pull requests always fail** the description and commit checks.
- **Browsers are asked to report network errors to Cloudflare,** which the page does not tell visitors.
- **Private vulnerability reporting is off,** although `SECURITY.md` points to it.
- **The headers can be stricter.** The Content Security Policy starts from `'self'` instead of `'none'`, and only 8
  browser features are blocked.

## 3. Requirements

| ID | Priority | Requirement | Proof |
| --- | --- | --- | --- |
| R1 | Must | `/assets/*` has no long cache rule. Cloudflare's default applies: ask again each time | Test in `deployment.config.test.ts`; `curl` on the live site after the merge |
| R2 | Must | `package.json` names `npm@11.21.3` in `packageManager`, the version that belongs to `.nvmrc` | Test in `scripts/install/`; the npm version in a Cloudflare build log |
| R3 | Must | `.npmrc` contains `allow-git=root` and `allow-remote=root` | `npm ci` passes; `minerva-ui-lib doctor` no longer reports them |
| R4 | Must | Dependabot's pull requests skip the description and commit checks. Everyone else's do not | The next Dependabot pull request is green |
| R5 | Must | The site sends exactly the headers of section 4 | Tests for each value; `e2e/api.spec.ts` |
| R6 | Must | All 39 signals and 12 checks read the same as before | Comparison of two readings, before and after |
| R7 | Must | The header and the meta tag in `index.html` carry the same policy | The existing sync test |
| R8 | Must | "Copy my report" still works | End-to-end test with the clipboard |
| R9 | Should | Outdated statements are corrected (section 5, step 1) | Review |

## 4. The strict headers

Tested on 25 December 2026 with the unchanged app in Chromium, served by `wrangler dev`.

**Content-Security-Policy**

| Directive | Now | New |
| --- | --- | --- |
| `default-src` | `'self'` | `'none'` |
| `worker-src` | `'self'` | `'none'`, because the app starts no worker |
| `script-src`, `style-src`, `img-src`, `font-src`, `connect-src`, `manifest-src` | `'self'` | unchanged |
| `object-src`, `base-uri`, `form-action`, `frame-ancestors` | `'none'` | unchanged |
| `require-trusted-types-for` | `'script'` | unchanged |
| `trusted-types` | `default` | unchanged. `'none'` would mean changing the app's start-up code |

**Other headers**

| Header | New value |
| --- | --- |
| `X-Frame-Options` | `DENY`, for browsers that ignore `frame-ancestors` |
| `Origin-Agent-Cluster` | `?1` |
| `X-Permitted-Cross-Domain-Policies` | `none` |
| `Permissions-Policy` | The 45 features below, each with `=()` |

`accelerometer`, `aria-notify`, `autoplay`, `bluetooth`, `camera`, `captured-surface-control`, `compute-pressure`,
`deferred-fetch`, `deferred-fetch-minimal`, `digital-credentials-create`, `digital-credentials-get`,
`display-capture`, `focus-without-user-activation`, `fullscreen`, `gamepad`, `geolocation`, `gyroscope`, `hid`,
`identity-credentials-get`, `idle-detection`, `language-detector`, `language-model`, `local-network`,
`local-network-access`, `loopback-network`, `magnetometer`, `media-playback-while-not-visible`, `microphone`,
`on-device-speech-recognition`, `otp-credentials`, `payment`, `picture-in-picture`, `private-state-token-issuance`,
`private-state-token-redemption`, `publickey-credentials-create`, `publickey-credentials-get`, `serial`,
`speaker-selection`, `summarizer`, `sync-xhr`, `translator`, `unload`, `usb`, `web-app-installation`,
`xr-spatial-tracking`

HSTS, `Referrer-Policy`, `nosniff`, COOP, CORP, `Accept-CH` and the API's headers stay as they are.

**Deliberately not used, because they change what the app reads**

| Setting | Effect in the test |
| --- | --- |
| Blocking `encrypted-media` | The media signal loses the copy-protection systems |
| Blocking `ch-ua-*` | The version signal and the browser ID change, and the client hints check loses its result |
| Blocking the other features the permissions signal asks for, such as `midi` or `local-fonts` | The permissions signal and the browser ID change |
| `Cross-Origin-Embedder-Policy` | The timer and tampering signals change |

**Limits of the test:** Chromium without a graphics card, so the WebGPU signals were not exercised. Step 3 repeats it on
a real computer, and in Firefox and WebKit.

## 5. Steps

Each step is one pull request. None of them changes the app, so none gets a release.

### Step 1: Repository fixes (R2, R3, R4, R9)

| File | Change |
| --- | --- |
| `package.json` | `"packageManager": "npm@11.21.3"` |
| `.npmrc` | `allow-git=root` and `allow-remote=root`, each with a comment |
| `scripts/install/install-scripts-policy.test.ts` | Checks both, and that the npm version is 11.17 or newer |
| `.github/workflows/pr-checks.yml` | Both jobs: skip when `github.event.pull_request.user.login` is `dependabot[bot]`. The secret scan still runs |
| `.nvmrc`, `.node-version` | Node.js 26.15.1. `.node-version` is new, and a test keeps both equal |
| `.gitattributes` | Copy from the library |
| `AGENTS.md` | Add the library's line `For UI work, read node_modules/minerva-ui-lib/docs/agents.md first.` Correct the rules on releases, changelog and formatting to the owner's decisions |
| `SECURITY.md` | Remove "or Durable Object access" |
| `docs/agents/security-checklist.md` | Remove the Durable Object example and the rules for Python and Rust |
| `src/i18n/utils/create-i18n.utils.ts` | Comment only: link to the installed library version |
| Four files that mention `concept/` | Comments only: the folder is not in the repository |

If Node.js 26.15.1 ships another npm version, `packageManager` names that one.

### Step 2: Caching (R1)

Remove the `/assets/*` rule from `public/_headers`. Turn its test around: no path may have a long lifetime. Browsers then
ask whether each file changed and usually get a short "not modified".

### Step 3: Headers (R5 to R8)

1. Write the tests with the values of section 4. They fail.
2. Change `src/app/config/deployment.config.ts` and `public/_headers`. A test keeps the list of features in both.
3. Add an end-to-end test that fails on any policy violation in the console, and one for "Copy my report".
4. Compare two readings on a computer with a graphics card, before and after, in Chromium, Firefox and WebKit.
5. Write ADR 0014 with the table of what is not used and why.

### Steps for the owner

| When | Where | What |
| --- | --- | --- |
| Now | GitHub → Settings → Advanced Security | Switch on private vulnerability reporting and Dependabot security updates |
| Now | Cloudflare → Network | Switch off Network Error Logging |
| After step 1 | GitHub → Settings → Rules → `main` | Require: `Biome`, `TypeScript`, `Vitest with coverage`, `Production build`, `Playwright`, `Dependency review`, `npm audit and signatures`, `Workflow audit (zizmor)`, `analyze`, `Description has the required sections`, `Commits follow Conventional Commits`, `No secrets in the commits` |
| After step 1 | Cloudflare → Workers Builds, newest log | Confirm npm 11.21.3 |
| Any time | Cloudflare → Security rules | Confirm the rate limiting rule for `/api/` |
| Any time | Cloudflare account | Confirm two-factor sign-in |
| Optional | Cloudflare → DNS | Add a CAA record. It applies to all of `mnrv.cc`, so check the certificates of the other sites first |

Afterwards, update the table in [docs/edge.md](../edge.md).

## 6. Security

| Threat | Control |
| --- | --- |
| An injected script loads code or sends data | `default-src 'none'`, same-origin only, Trusted Types |
| An injected script uses a device or sign-in feature | 45 features blocked |
| A dependency runs code during a production build | The npm version that enforces the block list |
| A dependency pulls code from outside the registry | `allow-git`, `allow-remote` |
| A broken or malicious change reaches `main` | Required checks |

**Remaining risk:** WebRTC is not covered by the Content Security Policy. The app needs it for one signal.

## 7. How to undo it

Revert the pull request; Cloudflare deploys the old headers. No header here is remembered by browsers, except HSTS,
which does not change.
