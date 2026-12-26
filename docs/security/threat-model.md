# Threat model

- **Scope:** the site https://fingerprint-me.mnrv.cc, its Worker (`edge/`), and the way code gets there
- **Date:** 2026-12-26
- **Update this file** when a change adds input, a header, an outside host, a dependency, a permission or a workflow, or anything that stores or sends data. How to report a vulnerability is in [SECURITY.md](../../SECURITY.md).

The app reads a lot about its visitors on purpose, to show them. So the promise that this stays with them is the first thing to protect.

## 1. What we protect

| Asset | Why it matters |
| --- | --- |
| A1. The visitor's reading | IP address, location and browser ID are personal data. The page promises that nobody keeps them |
| A2. Code running on the page | A script injected there could send the reading away |
| A3. The way to `main` and to Cloudflare | What reaches `main` is deployed to every visitor |
| A4. The Worker's quota and good name | A flood could stop the server part of the page, or use the Worker against others |
| A5. True statements | The page teaches. A wrong value or a wrong promise harms its purpose |

## 2. Who might attack

| Actor | What they can do |
| --- | --- |
| T1. Another website | Makes its visitors' browsers call the API, or shows the site in a frame |
| T2. A script without a browser | Calls the API with any header, as often as it likes |
| T3. A compromised dependency or action | Runs code during installation, in the build, or on the page |
| T4. Someone with a pull request | Controls the title, the description and the code of a branch |
| T5. A hostile network answer or storage | A manipulated DNS answer, or changed contents of localStorage |
| T6. A developer or agent in a hurry | Means no harm, but weakens a control to make something work |

## 3. Threats and controls

| ID | Threat | Controls | Proof |
| --- | --- | --- | --- |
| TM1 | The reading is stored or sent away (A1, T6) | No database, cache or Durable Object, Worker logs off, `no-store` ([0006](../adr/0006-stateless-edge-api.md)). The ID is computed in the page. Only the language is saved ([0003](../adr/0003-state-in-localstorage.md)). `connect-src 'self'` | `deployment.config.test.ts`, `router.test.ts`, `e2e/api.spec.ts` |
| TM2 | A script is injected (A2, T3) | `default-src 'none'`, no inline scripts, no workers, `base-uri` and `form-action` `'none'`, Trusted Types with one policy that only lets the app's own scripts pass ([0014](../adr/0014-strict-security-headers.md)). React escapes all text; `dangerouslySetInnerHTML` is a lint error | `deployment.config.test.ts`, `trusted-types.test.ts`, `e2e/headers.spec.ts` |
| TM3 | An injected script uses a camera, a sensor or a sign-in (A2) | `Permissions-Policy` blocks 45 features the app never uses ([0014](../adr/0014-strict-security-headers.md)) | `blocks 45 browser features, each named once` |
| TM4 | The site is shown in a frame, or opened by another window (A5, T1) | `frame-ancestors 'none'`, `X-Frame-Options: DENY`, COOP and CORP `same-origin` | `deployment.config.test.ts` |
| TM5 | Another website uses its visitors to call the API (A4, T1) | `Sec-Fetch-Site` must be `same-origin` or `none`, otherwise 403. No CORS headers ([0009](../adr/0009-api-fetch-metadata-gate-and-rate-limit.md)) | `router.test.ts` |
| TM6 | A flood of requests (A4, T2) | 300 requests a minute for each IP address, counted before any lookup. The limiter fails closed. A second rule in the Cloudflare dashboard ([0009](../adr/0009-api-fetch-metadata-gate-and-rate-limit.md)) | `router.test.ts`: over the limit, and `fails closed with a 500 when the limiter itself breaks` |
| TM7 | The API echoes credentials (A1, T2) | `Cookie`, `Authorization`, `Proxy-Authorization` and `cf-access-*` are never in the answer. The number and length of headers are limited ([0006](../adr/0006-stateless-edge-api.md)) | Tests in `edge/info/` |
| TM8 | The Worker is used to reach another host (A4, T2) | One fixed host, `cloudflare-dns.com`. The DNS name is built only from the validated IP address ([0006](../adr/0006-stateless-edge-api.md)) | Tests in `edge/reverse-dns/` |
| TM9 | Hostile data breaks or misleads the page (A5, T5) | Server answers, the DNS answer, saved settings and CSS probe hits are checked against an allowlist ([0003](../adr/0003-state-in-localstorage.md), [0011](../adr/0011-css-probe-hits-as-static-files.md)). Errors say nothing about the inside | Tests in `src/settings/schema/`, `src/server-info/` and `src/css-probe/` |
| TM10 | A dependency runs code while it is installed (A3, T3) | Install scripts are denied unless reviewed, and an unreviewed one stops the installation ([0010](../adr/0010-dependency-install-scripts-policy.md)). Code from git or a web address is refused | `install-scripts-policy.test.ts` |
| TM11 | A hijacked version of a dependency or action (A3, T3) | Exact versions, lockfile, 7 days of waiting, `npm audit` with signatures, dependency review, actions pinned to a commit | `check-pinned.test.ts`, the check `Security` |
| TM12 | A pull request takes over CI (A3, T4) | Workflows start without permissions, never use `pull_request_target`, and pass titles and descriptions as environment variables only. zizmor and CodeQL scan the workflows | `workflows.test.ts`, the check `Security` |
| TM13 | A release that nobody intended (A3, T4) | Only the admin role creates `v*` tags, and nobody moves or deletes one. The tag must be on `main`. The job that publishes runs no code from the repository ([0015](../adr/0015-releases-from-a-tag.md)) | `check-release.test.ts`. The tag rules exist only on GitHub |
| TM14 | A secret gets into the repository (A3, T6) | gitleaks in the commit hook, on every pull request, and every night over the full history. The Worker and GitHub hold no Cloudflare credentials | `pre-commit.test.ts`, the check `No secrets in the commits` |
| TM15 | A control is weakened by accident (T6) | Tests compare the headers and `wrangler.jsonc` with the decisions, also after an update of `minerva-ui-lib` ([0016](../adr/0016-headers-from-minerva-ui-lib.md)). `CODEOWNERS` lists the critical paths. CodeQL findings stop a merge | `deployment.config.test.ts`, `e2e/build.spec.ts`. The merge rules exist only on GitHub |

## 4. Remaining risks

- **WebRTC is not covered by the Content Security Policy.** The app needs it for one signal, and an injected script could use it to send data.
- **Clients that are not browsers** can leave out `Sec-Fetch-Site`. Only the rate limit stops them.
- **`minerva-ui-lib` does not wait 7 days** ([0012](../adr/0012-npm-cooldown-exemption-for-minerva-ui-lib.md)). If the owner's npm account is taken over, only the review of the update protects the app.
- **A saved report is out of our hands.** "Download report" writes the reading, IP address included, to a file on the visitor's device, and other programs there can read it. It is made in the page on a click only and sent nowhere. The page says what is in it, and the file name has no browser ID ([0017](../adr/0017-black-and-white-design-with-a-dark-mode.md)). Proof: `e2e/footer.spec.ts`.
- **Cloudflare sees every request.** Browsers may also report failed connections to it. The page says so.
- **Settings outside the repository,** on GitHub and Cloudflare, can change without a test noticing. Those of Cloudflare are listed in [the edge](../edge.md#settings-in-the-cloudflare-dashboard).
- **Dependencies are not isolated while the app is built.** A malicious one that passes all checks could change the result.
