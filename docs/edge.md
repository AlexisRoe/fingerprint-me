# The edge: Worker and Cloudflare settings

What runs on Cloudflare for https://fingerprint-me.mnrv.cc, and which settings protect it. For people who change
`edge/`, `wrangler.jsonc` or `public/_headers`, and for the owner of the Cloudflare account.

The reasons are in the decision records: [0004](decisions/0004-deploy-via-cloudflare-workers.md) (deployment),
[0006](decisions/0006-stateless-edge-api.md) (stateless API),
[0009](decisions/0009-api-fetch-metadata-gate-and-rate-limit.md) (abuse limits) and
[0011](decisions/0011-css-probe-hits-as-static-files.md) (CSS probe).

## What runs where

One Worker serves the whole site. Its code runs for `/api/*` only. Cloudflare answers every other path straight from
the built files.

```mermaid
flowchart LR
  B["Visitor's browser"] --> CF["Cloudflare<br/>TLS, DDoS protection, dashboard rules"]
  CF -->|"/api/*"| W["Worker code<br/>edge/app/main.ts"]
  CF -->|"everything else"| A["Static files<br/>dist/ with public/_headers"]
  W --> G["Gates: method, origin, rate limit"]
  G --> I["/api/info"]
  G --> P["/api/css/{token}/probe.css"]
  I -->|"reverse DNS, at most 1.5 s"| D["cloudflare-dns.com"]
```

| Path | Answered by | What it returns |
| --- | --- | --- |
| `GET /api/info` | Worker | What the server sees about this request: IP address, location, network, TLS, client hints and headers |
| `GET /api/css/<token>/probe.css` | Worker | The style sheet of the CSS-only signals. The token must be a lowercase UUID v4 |
| any other `/api/*` | Worker | 404 as JSON |
| `/css-probe/hit.gif` | Static file | A 43-byte image the probe style sheet loads |
| everything else | Static file | The app. An unknown path gets `index.html` |

## How a request passes the Worker

Every `/api/*` request passes these gates in this order (`edge/app/router.ts`):

| Gate | Refuses | Answer |
| --- | --- | --- |
| Method | Everything but `GET` | 405 |
| Origin | Requests that another website made the browser send (`Sec-Fetch-Site`) | 403 |
| Rate limit | More than 300 requests a minute from one IP address | 429 with `Retry-After: 60` |

- **It fails closed.** Any unexpected error, a failing rate limiter included, becomes a 500 that says only
  `internal_error`.
- **The origin gate protects against other websites, not against scripts.** A client that is not a browser can leave
  the header out. The rate limit covers those.

## What the Worker must never do

These are promises to visitors. Tests in `edge/` and `e2e/api.spec.ts` guard them.

- **Store or log a request.** There is no database, no cache and no Durable Object, and Worker logs are off.
- **Echo credentials.** `Cookie`, `Authorization`, `Proxy-Authorization` and `cf-access-*` are left out of the answer.
- **Call another host than `cloudflare-dns.com`.** The DNS name is built only from the validated IP address, and the
  answer is checked before it is used.
- **Allow other origins.** There are no CORS headers.

## Code map

| Folder in `edge/` | Holds |
| --- | --- |
| `app/` | Entry, router with the gates, bindings |
| `info/` | The answer of `/api/info`, and the headers that are hidden |
| `reverse-dns/` | The DNS lookup and its validation |
| `css-probe/` | The generated style sheet |
| `shared/` | Security headers and the JSON answer |

Types shared with the app are in `src/shared/types/api.types.ts`. The Worker has its own `tsconfig.edge.json`, and its
tests run in Node.js.

## Settings in this repository

`src/app/config/deployment.config.test.ts` fails when one of these changes by accident.

| Setting | Where | Why |
| --- | --- | --- |
| Worker code runs for `/api/*` only | `wrangler.jsonc`, `run_worker_first` | Fewer requests reach code |
| `workers_dev` and `preview_urls` are off | `wrangler.jsonc` | One address only, so no copy without the rules of the domain |
| `observability` is off | `wrangler.jsonc` | No Worker logs of visitors' requests |
| `send_metrics` is off | `wrangler.jsonc` | Wrangler reports nothing about its use |
| Rate limit `API_LIMITER`, 300 in 60 seconds | `wrangler.jsonc` | Limits floods. The counter is in memory only |
| `env.local` has no routes | `wrangler.jsonc` | Its high limit can never reach the live domain |
| Security headers of the files | `public/_headers` | Content Security Policy, blocked browser features, HSTS and others. What is left out, and why: [0014](decisions/0014-strict-security-headers.md) |
| Security headers of the API | `edge/shared/constants/api-headers.constants.ts` | `_headers` does not apply to answers of the Worker |

There are no secrets: the Worker has no variables, and GitHub holds no Cloudflare credentials.

## Settings in the Cloudflare dashboard

Nothing in this repository can enforce these. "Seen" means checked from outside on 25 December 2026. "Recorded" means
written down in a decision record, but only the dashboard can confirm it.

| Setting | State | How it is known |
| --- | --- | --- |
| HTTP is redirected to HTTPS | On | Seen: 301 |
| Minimum TLS version | 1.2 | Seen: 1.0 and 1.1 are refused, 1.2 and 1.3 work |
| HTTP/3 and Encrypted Client Hello | On | Seen in the DNS record |
| DNSSEC | On | Seen: signed answers |
| Custom domain of the Worker | `fingerprint-me.mnrv.cc` | Seen |
| Rate limiting rule for `/api/`, about 150 requests in 10 seconds per IP | On | Recorded in [0009](decisions/0009-api-fetch-metadata-gate-and-rate-limit.md) |
| Bot Fight Mode | Off on purpose. It would block Tor and privacy browsers, and break the API calls | Recorded in [0009](decisions/0009-api-fetch-metadata-gate-and-rate-limit.md) |
| Build on every push to `main`: `npm ci && npm run build`, then `npx wrangler deploy` | On | Recorded in [0004](decisions/0004-deploy-via-cloudflare-workers.md) |
| Network Error Logging | **On. Should be off** | Seen: `nel` and `report-to` headers on every answer |
| CAA record: which authorities may issue certificates | **None** | Seen |

**Network Error Logging** asks browsers to report failed connections to `a.nel.cloudflare.com`. Cloudflare says it drops
the IP address at once. It is still a request the site does not tell visitors about. It can be switched off under
**Network → Network Error Logging Monitoring**.

These cannot be seen from outside and have not been checked:

- the npm version that Cloudflare builds with (it uses 10.9.2 unless `package.json` names another one);
- who has access to the account, and whether two-factor sign-in is required;
- Web Analytics, which must stay off because it would add a script.

## Check it yourself

```bash
curl -sI https://fingerprint-me.mnrv.cc/                                                    # headers of the page
curl -sI -X GET https://fingerprint-me.mnrv.cc/api/info                                     # headers of the API
curl -s -o /dev/null -w '%{http_code}\n' -H 'Sec-Fetch-Site: cross-site' \
  https://fingerprint-me.mnrv.cc/api/info                                                   # 403
```

Run the Worker locally with `npm run dev:edge` (port 8787). The end-to-end tests use the same setup.

## When you change something here

- **A new route** passes the same gates and stores nothing. It uses `jsonResponse`, which sets the headers.
- **A new outside host** needs a decision record, and the page has to tell visitors about it.
- **A dashboard setting** is also changed in the table above. Nothing else records it.
