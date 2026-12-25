# Changelog

All notable changes to this project are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.2.1] - 2026-12-25

### Changed

- **Clearer icons:** signals about the device show a laptop, and those about graphics and sound a palette. Before, they
  showed a USB plug and a video camera.
- **Fewer parts of our own:** the signal cards and the icon tiles come from `minerva-ui-lib` 0.9.0.

## [1.2.0] - 2026-12-25

### Added

- **"Under the hood" shows your own reading:** the test pictures your browser drew, the hashes that lead to your ID,
  the signals that give away the most, and what the server saw.

### Changed

- **Your fingerprint opens the page:** a large drawing of it stands beside the headline, and the ID card below it
  uses the full width. The ridges are smooth curves now, so the drawing looks different; the ID is the same.
- **Identifying power is a scale:** it shows where you stand, and which group your bits are enough to single out one
  person in: a village (10 bits), a city (20) or the whole world (33). Before, the bar was full from 44 bits on.
- **Sections look less alike:** "How this page works" shows a visit as three connected steps. "What fingerprinting
  means for you" has one large card, with a new comparison of a cookie and a fingerprint, above three small ones. The
  signals, "Ways to avoid it" and "Further reading" start at the left edge.
- **Icons and section names:** every signal shows the icon of its category, as do the filters. The cards of "What
  fingerprinting means for you" and "Under the hood" have icons, and a short name stands above each headline.

## [1.1.0] - 2026-12-25

### Added

- **A menu on phones and tablets:** below 1024px the links to the page's sections are now in a menu. Before, phones
  did not show them at all.
- **"Further reading" is in the navigation**, in the header and in the menu.
- **Invisible characters in raw values are shown:** "All data received" marks characters that could hide or
  reorder text, such as U+202E.

### Changed

- **A new design from [minerva-ui-lib](https://github.com/AlexisRoe/minerva-ui-lib) 0.8.0:** its components, fonts
  (Inter and Roboto Mono), icons and colours replace the app's own "Bold" design. The dark bands and the orange
  are gone. Check outcomes and the person-or-script verdict are told apart by words and icons, not by colour.
- **The Minerva owl** is the new logo and app icon.
- **Wide screens** show 3 signal cards and checks per row instead of 4.
- **The language menu** opened with Enter now focuses the first language instead of the current one.
- **The navigation links follow the order of the page:** "How this works" is now second.
- **The language menu lists names only:** the country flags are gone.
- **Page size:** the script grew from 186 KB to about 314 KB (gzipped), because of the library's accessible menus,
  popovers and form controls.
- **For developers:** Tailwind CSS 4 is used for layout
  ([ADR 0013](docs/decisions/0013-minerva-ui-lib-design.md) replaces ADR 0008). `minerva-ui-lib` is exempt from the
  7-day npm cooldown, its dependencies are not
  ([ADR 0012](docs/decisions/0012-npm-cooldown-exemption-for-minerva-ui-lib.md)).

### Removed

- The app's own design tokens, component style sheets, toast, globe icon and rating dots, and the Archivo and
  Overpass Mono font packages.

### Fixed

- **The browser ID no longer depends on the page's design:** the emoji signal inherited its font weight from the
  page. It now sets every text style that changes sizes, so the ID stays the same with the new design.

## [1.0.4] - 2026-12-24

### Changed

- **The project is now called "Minerva: fingerprint me":** the repository and the package are named
  `minerva-fingerprint-me`. GitHub redirects links to the old repository. The website, its address
  (https://fingerprint-me.mnrv.cc) and its behaviour stay the same.
- **"Copy my report" names the new project:** the report's `generator` value is now `minerva-fingerprint-me`
  instead of `fingerprint-me`.

## [1.0.3] - 2026-12-07

### Changed

- **The CSS-only probe costs 2 worker requests instead of about 60 (#37):**
  - **Hits are a static file:** each probe hit is now the static file `/css-probe/hit.gif?t=<token>&test=…&value=…`. Cloudflare serves it without running the worker.
  - **The page reads the answers itself:** it reads which hit files loaded from the browser's Resource Timing list, instead of asking the server. CSS alone still decides the answers, and they are the same as before.
  - **Cost per reading:** only `/api/info` and the probe stylesheet reach the worker. There are no Durable Object requests, so the free plan and the per-IP rate limit go much further.
  - **Docs:** [ADR 0011](docs/decisions/0011-css-probe-hits-as-static-files.md) replaces ADR 0007.
- **Disclaimer and technical texts:** the CSS probe notes now say that the images are plain files Cloudflare delivers, that the page reads which ones loaded, and that nothing is recorded. English, German and Spanish.

### Removed

- **The probe's `hit` and `result` API routes** now answer 404.
- **The `CssProbeSession` Durable Object:** migration `v2` deletes it on the next deploy. The server holds no state per reading any more.

## [1.0.2] - 2026-12-07

### Fixed

- **"Read again" stays fast and current, however often it is clicked (#38):** the browser keeps at most 250
  entries in its Resource Timing list and records nothing more once it is full, which happened from the 4th
  re-read in a page. From then on the CSS probe waited its full 2 s before asking for its answers, and the RTT
  card's "seen by the page" round trip showed an earlier reading's value. Every reading now empties the list
  first, so it sees only its own requests.

## [1.0.1] - 2026-12-07

No change to the app's behaviour.

### Security

- **Dependency install scripts are denied unless reviewed (#36):** the install scripts of esbuild, workerd and
  fsevents were reviewed and denied (none is needed: their binaries come from lockfile-pinned optional
  dependencies or ship prebuilt), and `strict-allow-scripts` makes an install fail on any install script that
  was not reviewed yet, instead of only warning. A test checks the policy, and
  [ADR 0010](docs/decisions/0010-dependency-install-scripts-policy.md) explains it, why npm's built-in
  mechanism was chosen over LavaMoat, and how to review a new install script.

## [1.0.0] - 2026-12-06

The first stable release: the app is feature-complete for its purpose, and the README now explains it to
developers and learners. No change to the app's behaviour.

### Added

- **Screenshots** of the desktop and mobile page in `docs/screenshots/`, taken with sample location data.

### Changed

- **README rewritten for developers and learners (#21):** introduction (an educational project built security
  by design, and how AI was used in every step), table of contents, short description, screenshots, feature
  list, how to start, every npm command, an architecture diagram and a code-flow diagram (mermaid), security,
  translations, decisions, the credit to FingerprintJS, and the licence.

## [0.19.0] - 2026-12-06

### Added

- **Disclaimer in the footer:** under the build line, in the same small type, a "Disclaimer" link opens a
  popover above it with the notes the footer used to show: nothing about you is stored, the WebRTC STUN
  request to Cloudflare and the single request to this page's own server, and the CSS probe's two-minute
  memory. Close it with the × in its top right corner, Escape, the link itself or a click elsewhere. English,
  German and Spanish.

### Changed

- **"Under the hood" on a dark band:** the section now sits on a full-width black band under an orange rule,
  like "How this page works", with its topics as outlined cards.

## [0.18.0] - 2026-12-06

### Added

- **Technical details on every signal card (#20):** an opened card explains how the signal is read (the exact
  browser APIs or protocols), what its raw value contains, and links at least one official specification (W3C,
  WHATWG, IETF RFCs, Ecma, Khronos, Unicode, IANA). A test fails if a signal has no reference or one points
  anywhere but a standards body over `https:`.
- **"All data received" on every signal card (#20):** a button reveals the complete raw value of a reading, for
  example every detected font, as a numbered list, key/value rows or a single text, with its item count, its
  SHA-256 and whether it counts towards the browser ID or is randomised by the browser. Readings that failed
  say that no data was received. Values are shown as plain text only.
- **"Under the hood" section (#20):** how the page works technically: reading pipeline, hashing and the browser
  ID, entropy, the edge worker, reverse DNS, the CSS-only probe, the consistency checks and the security model.
  Reachable from the header navigation.
- **"Further reading" section (#20):** the last section of the page lists 14 studies, standards and guides (EFF,
  UC San Diego, Inria, IEEE S&P, NDSS, W3C, Google Chrome, Mozilla, WebKit, Tor Project), each with publisher,
  description and the day the link was added, in the visitor's language.
- The footer's build hash now links to its commit on GitHub.

### Changed

- **Simpler footer:** the report buttons are centred, and the build line is always the last line of the page,
  inside the orange band, 1rem above the bottom edge and well apart from the buttons.
- The ID card no longer shows the "drawn from your ID" caption under the drawing (screen readers still get it
  as the drawing's name).

### Removed

- The three notes in the footer (nothing stored, the STUN and server requests, the CSS probe's memory). The
  same facts are explained in "Under the hood" and in the WebRTC signal's technical details.

All new texts are available in English, German and Spanish.

## [0.17.0] - 2026-12-06

### Added

- **Build line in the footer:** centred at the bottom of the page, "Built 2026-12-06 20:31 UTC (510f390) ·
  v0.17.0" shows when the served build was made (UTC), from which commit, and its version, so you can check
  what is actually deployed. The commit comes from Cloudflare Workers Builds, GitHub Actions or the local git
  checkout; anything invalid shows as `unknown`.

### Security

- **API calls from other websites are refused (#9):** the edge API answers 403 `forbidden` when the browser
  says another site sent the request (`Sec-Fetch-Site` other than `same-origin` or `none`).
- **Per-IP rate limit on the API (#9):** 300 requests per minute per IP, checked before any reverse DNS lookup
  or Durable Object access. Above it, the API answers 429 `too_many_requests` with `Retry-After: 60`. The
  counter is held by Cloudflare for the minute only and never stored.
- **HSTS and `X-Frame-Options: DENY` on API responses (#9)**, and HSTS on the CSS-probe stylesheet and hits.

### Changed

- `npm run dev:edge` and the end-to-end tests run the Worker with `wrangler dev --env local`, which raises
  the rate limit for local use.

## [0.16.0] - 2026-12-06

### Changed

- **New "Bold" design (#10):** cream, ink and orange with square 2px borders, hard offset shadows and large
  condensed uppercase headings, set in the self-hosted Archivo variable font. Data, logic and texts are
  unchanged.
- **Aligned, equal-size grids on every screen:** signal cards show 4 per row on wide screens (from 1440px), 3 on
  desktops, 2 on tablets and 1 on phones; consistency checks follow the same columns. Every closed card has the
  same size, and their names, values and Identifies and Stable bars line up across a row. An opened card spans
  the full width without leaving a hole in the grid. "What it means" cards and consistency checks are all the
  same size. The protection ladder's columns line up on every rung, with each trade-off and bar level with the
  description rather than the larger name. "How this page works" shows three numbered columns side by side.
- **"How you type and move" as a dark band:** like "What it means", the behaviour demo now sits on a
  full-width black band, with its panels as light cards.
- **Ratings as bars:** "Identifies" and "Stable" are shown as bars under their labels instead of rows of dots.
- Long values in a closed signal card are cut after two lines; open the card to see the full value.

## [0.15.0] - 2026-12-06

### Changed

- **ID card shows where you seem to be:** the "Protection found" cell is replaced. It now shows the location
  the server derives from your IP address ("Berlin, DE", or only the country), labelled "Location". When no
  location is known (the server cannot be reached or knows none), it shows the time zone your device is set
  to ("Europe/Berlin (UTC+01:00)"), labelled "Time zone". With neither, it says "Unknown". English, German and
  Spanish. Nothing new is read or sent: both values come from the existing location and time zone signals.

### Removed

- **Protection detection:** the card no longer names Brave, randomised values or Firefox resistFingerprinting.
  Signals that change on every read are still marked in the signal list.

## [0.14.0] - 2026-12-06

### Added

- **Loading overlay on first load (#12):** the page no longer flickers while the browser is read. A fingerprint
  is drawn ridge by ridge over the whole page with "Reading your browser…" (English, German, Spanish). It stays
  until the reading is done and at least 1.5 s have passed, then fades out to the finished page. It shows only
  once per visit: "Read again" keeps its inline reading state. While it is up, the page behind it cannot be
  focused and is not announced to screen readers. With reduced motion, the ridges appear at once and the
  overlay disappears without a fade.

## [0.13.0] - 2026-12-06

### Changed

- **Language menu on every screen (#18):** the EN / DE / ES buttons in the header are gone. A white flag
  button opens a menu listing English, Deutsch and Español with their country flags, on wide screens as on
  phones. The picked language is still saved on the device (localStorage) and kept after a reload.

## [0.12.0] - 2026-12-06

### Added

- Server-side additions from the review of the usual fingerprinting signals (#23):
  - **IPv6 network:** `/api/info` now returns the address's /64 network (`ip.prefix64`). It is the ISP line,
    which stays the same while the browser rotates the rest of the address. Shown in the IP address signal.
  - **Round trip seen by the page:** `/api/info` answers with `Server-Timing: edge;dur=<ms>`, the worker's own
    time. The round trip signal subtracts it from the page's wait for the first byte and shows the result
    next to the round trip Cloudflare measured.
  - **New check "Network delay: server vs. page":** when the page waits more than 50 ms longer than
    Cloudflare's round trip, it gives a hint of a proxy. There are now 12 checks.
- README: a section on the signals this app cannot read on Cloudflare Workers (TCP/IP, raw TLS, HTTP/2 framing,
  header order) and why the old history leaks are left out.

## [0.11.0] - 2026-12-06

### Added

- Five new signals from the review of the usual and experimental fingerprinting signals (#23):
  - **WebAssembly features:** which of twelve newer engine features (SIMD, threads, exceptions, garbage
    collection, tail calls, 64-bit memory and more) the engine supports. Tested by validating tiny built-in
    modules; nothing is compiled or run. Part of the ID.
  - **Video hardware and DRM:** how well six video and audio formats decode (in hardware, smoothly or at all),
    how four record, and which copy-protection systems (Widevine, PlayReady, FairPlay, Clear Key) the browser
    offers. Each question has a time limit. Not part of the ID.
  - **Timer precision:** the smallest step of `performance.now()` (Chrome 100 µs, Firefox and Safari 1 ms,
    Tor 100 ms) and whether the page is cross-origin isolated. Not part of the ID.
  - **System colours:** how the system draws 19 CSS system colours (accent, highlight, buttons, fields) and
    the small, large and dynamic viewport heights. Not part of the ID, because dark mode changes it.
  - **Patched browser functions:** checks whether 21 functions fingerprinting scripts read are still the
    browser's own code, by their name, source text and `prototype`, and looks for copies put directly on
    `navigator` and `screen`. It also records the stack trace format and the number of globals. Not part of
    the ID.
- A new consistency check, "Patched browser functions": a mismatch names the replaced functions, as left
  by user agent switchers, anti-fingerprinting extensions and bots. There are now 11 checks.

### Fixed

- Clicking a section link while the browser was still being read could stop the scroll short of the
  section: the check list grew from a short note to all its checks during the scroll. Each check now
  shows its title as "Waiting" while the browser is read, so the page keeps its height.

## [0.10.0] - 2026-12-06

### Added

- Three new signals from the review of the usual fingerprinting signals (#23):
  - **WebGL 3D drawing:** the graphics chip draws a small shaded 3D scene off screen and the pixels are hashed.
    It is drawn twice, and noise added by the browser is detected as for the canvas. Part of the ID.
  - **Audio output:** sample rate, latency and channel count of the speakers or headphones. No sound is
    played. Not part of the ID, because headphones change it.
  - **Browser window:** page and window size, the height of the browser bars, the window position and the
    screen orientation. Not part of the ID, because moving the window changes it.
- More detail in existing signals:
  - **Screen:** dock or taskbar offset (`availLeft`, `availTop`), pixel depth, and whether more screens are
    attached.
  - **Browser:** `appVersion`, `productSub`, `buildID`, `vendorSub`, and whether the built-in PDF viewer is on.
  - **Time zone:** the summer time signature (offsets on 1 January and 1 July).
  - **Touch:** `any-pointer` and `any-hover`, which reveal a mouse or pen attached to a tablet.
  - **Graphics card (WebGL):** the shader number precision of both shader stages.
  - **Media formats:** the codecs a WebRTC call can send, in the browser's order.
  - **Voices:** each voice's address (`voiceURI`).
  - **Cookies and storage:** how many bytes the site already stores.

### Changed

- The browser ID changes once after this update, because its signals now hold more detail.

## [0.9.1] - 2026-12-06

### Fixed

- Count texts now use the right singular or plural form in English, German and Spanish, e.g. "1 core" instead of
  "1 cores", "1 Stimme" instead of "1 Stimmen", "1 núcleo" instead of "1 núcleos". This covers the signal
  values (cores, touch points, voices, WebGPU features, emoji sizes, cameras, microphones and speakers), the
  bits, the signal counts and the GPU test's description and timeout message. Spanish also has its form for
  very large numbers.
- When a browser reports its memory class but not its core count, the processor card showed the raw text key
  instead of a value. It now shows the memory class alone.

## [0.9.0] - 2026-12-06

### Added

- Behaviour demo "How you type and move", below the signals.
  - **Typing:** the visitor types a sentence and sees their rhythm: how long keys are held and the gaps between
    them. A second attempt is compared with the first: similar, but never identical.
  - **Pointer:** moving a mouse, pen or finger across an area shows its speed, how straight the strokes are and
    jumps without time passing.
  - **Person or script:** an explained guess from instant keys, a fixed delay between keys, ruler-straight
    strokes, timeless jumps or machine-constant speed. Playwright's own typing and mouse moves are spotted as
    automated.
- **Privacy of the demo:**
  - It listens only on its own field and area; nothing is measured before the visitor types or moves there.
  - It keeps key timings but never which keys, so the typed text is never read.
  - Nothing is sent or stored. "Forget my input" clears everything.
  - The result enters the copied report only when the visitor ticks "Include in my copied report" (off by
    default), and only as derived numbers.
- Texts in English, German and Spanish, each with a sentence to type in its language.

## [0.8.0] - 2026-12-06

### Added

- Experimental, opt-in GPU timing test: a "Run GPU test" button below the signals runs a small WebGPU compute
  shader at eight contention levels, twice, for at most two seconds. It shows each run's timing signature, how
  alike the runs are, the median time per pass and the graphics adapter, or why the test could not run. Nothing
  runs before the click or while the browser is being read. The test stops when the page is hidden or left, or
  on "Read again". The result is not part of the ID or the bits, and nothing is sent.
- Consistency check "GPU timing vs. claimed graphics chip": a browser that claims a real graphics chip but runs
  the test as slowly as a software renderer (a virtual machine, bot or faked GPU) is a mismatch, and so is the
  reverse.
- Texts in English, German and Spanish, including how Safari, Brave, Tor and Mullvad Browser limit the test.

## [0.7.2] - 2026-12-06

### Fixed

- On a slow device the "Dark mode and display" signal could read as blocked: the CSS probe asked for its result
  shortly after the feature answers, before the media answers queued behind them had arrived. It now also waits
  for the media settings every engine reports (colour scheme, motion, colour range, pointer, hover).

## [0.7.1] - 2026-12-06

### Changed

- `npm run dev` now runs the whole app locally: it starts the worker (`dev:edge`), waits until it listens, then
  starts the interface's dev server, with prefixed output and Ctrl+C stopping both. The Vite dev server alone is
  `npm run dev:interface`.

### Fixed

- Without the local worker, the dev server answered `/api/*` with an empty `502 Bad Gateway`. It now answers a
  clean `503 {"error":"edge_unavailable"}` (never cached) and prints once how to start the worker.

## [0.7.0] - 2026-12-06

### Added

- Consistency checks section: nine comparisons of what the browser says with what the connection shows
  (WebRTC vs. server address, clock vs. address time zone, data-centre network, `Accept-Language` vs.
  `navigator.languages`, `User-Agent` header vs. script, client hints vs. user agent, remote control
  (`navigator.webdriver`), address country vs. languages, storage space of private windows), each consistent,
  mismatch, hint or not checked, with what it found and why it matters.
- "Copy my report": the whole reading (ID, every signal with value and hash, every check, what the server saw)
  as JSON, written to the visitor's own clipboard on click only, never sent anywhere.
- "Read again" in the footer, with a toast saying whether the ID stayed the same.
- The browser version signal records `navigator.webdriver`.

## [0.6.0] - 2026-12-06

### Added

- CSS-only signals: CSS feature support (44 `@supports` tests) and dark mode and display (13 `@media`
  settings), decided by the browser's styling alone. A probe stylesheet from the worker loads tiny images for
  the conditions that hold; script only starts the probe and reads the answer.
- `GET /api/css/<token>/probe.css`, `/hit/<test>/<value>` and `/result` on the worker, with a memory-only
  Durable Object per reading that accepts only catalogue hits and forgets them once read or after two minutes
  (ADR 0007). The footer discloses it.

### Fixed

- The speech voices signal waits up to 2.5 s and keeps looking until Chromium has filled the list; before, a
  busy first load could read it as blocked and change the browser ID.

## [0.5.0] - 2026-12-06

### Added

- Graphics signals: canvas drawing (text and shapes, drawn twice to detect noise), WebGL (unmasked GPU,
  limits, extensions), WebGPU adapter (vendor, architecture, features, limits), audio processing (rendered
  twice to detect noise), emoji shapes and installed fonts (about 120 candidates). WebGL and WebGPU run last,
  one at a time.
- Server signals from the edge worker, fetched once per reading and validated before use: internet address and
  provider, location from the address, TLS and HTTP version, and round trip to the Cloudflare data centre.
- WebRTC address via Cloudflare's public STUN server (`stun.cloudflare.com`), including local addresses that
  the browser does not hide; disclosed in the footer together with the request to the page's own server.
- Signals now get a per-reading context, so several signals share one server request.

### Fixed

- The emoji signal is measured in a generic font, so the browser ID no longer changes when the page's web font
  finishes loading after the measurement.

## [0.4.0] - 2026-12-05

### Added

- Signal engine: a contract for every signal (category, source, identifying and stability ratings, entropy,
  part of the ID or not), a registry, and a runner that reads all signals in parallel with a 3 s timeout per
  signal. A signal that throws or hangs is reported as failed without affecting the others.
- 18 script signals, each in its own folder: screen, processor and memory, touch, cameras and microphones,
  battery, browser version (with User-Agent Client Hints), speech voices, ad blocker, audio and video formats,
  maths engine, browser features, time zone, languages, keyboard layout, Do Not Track / GPC, storage,
  permissions and connection quality.
- Browser ID: SHA-256 over the stable, non-randomised signals, shown as `xxxx xxxx xxxx` with a drawing seeded
  from the ID, the number of signals read, the identifying power in bits with a bar, the recognised browser and
  any protection found (Brave, randomised values, Firefox resistFingerprinting). Kept in memory only.
- Signal explorer: search (also by keyword and category name, in any language), source filter, category chips
  with match counts, sort, one-open-at-a-time cards with where it comes from, reliability and how to block it,
  live result count, reset and empty state.
- "Inspect all N signals" link in the hero; EN/DE/ES texts for every new signal and value.

## [0.3.1] - 2026-12-05

### Changed

- wrangler 4.169.0 -> 4.171.0 and @cloudflare/workers-types 5.20261128.1 -> 5.20261203.1 (installed once
  without the 7-day cooldown, as an approved exception, to pick up the `ws` fix).
- Node.js 26.13.1 -> 26.14.0 (`.nvmrc`).

### Removed

- The temporary npm `overrides` pin of `ws` under `miniflare`; wrangler 4.171.0 ships `ws` 8.23.1, which fixes
  GHSA-37g9-w4hg-h9qr.

## [0.3.0] - 2026-12-05

### Added

- Edge API in the Cloudflare Worker (`edge/`): `GET /api/info` echoes what the server side sees about the
  request: IP address and version, reverse DNS name, IP-based location, network (ASN, hosting-provider flag,
  data centre, TCP/QUIC round-trip time), HTTP and TLS details, client hints and the request headers. Nothing is
  logged, cached or stored.
- Reverse DNS of the visitor's IP via Cloudflare DNS-over-HTTPS (fixed host, 1.5 s timeout, validated answer).
- `Accept-CH` for the high-entropy User-Agent Client Hints.
- `npm run dev:edge` runs the worker locally; the dev server forwards `/api` to it.
- ADR 0006 (stateless edge API).

### Changed

- The worker runs only for `/api/*` (`run_worker_first`); static assets are served as before.
- End-to-end tests run against `wrangler dev`, so they cover the real API routes next to the app.
- The convention test, TypeScript (`tsconfig.edge.json`) and Vitest (`edge` project) also cover `edge/`.

### Security

- API responses: GET only, no CORS, `no-store`, own security headers, credentials and Cloudflare Access tokens
  never echoed, generic error bodies. Workers observability and wrangler telemetry are off.
- `ws` is pinned to 8.23.1 under `miniflare` (npm `overrides`) to fix GHSA-37g9-w4hg-h9qr in the local
  development server until a wrangler release with the fix passes the 7-day cooldown.

## [0.2.0] - 2026-12-05

### Added

- Fingerprint Inspector design: header with section navigation, hero, "How this page works", "What
  fingerprinting means for you" and the "Ways to avoid it" protection ladder, built from the prototype's design
  tokens (colours, type scale, spacing, radii) with self-hosted Overpass and Overpass Mono fonts.
- Interface in English (default), German and Spanish with react-i18next. The first visit follows the browser's
  languages; a picked language is remembered on the device and sets `<html lang>`.
- Language switcher: EN / DE / ES toggle buttons on tablets and desktops, a flag button with a keyboard-operable
  menu on phones.
- Responsive layouts for phone (up to 600 px), tablet (up to 1024 px) and desktop; skip-to-content link.
- App icons from `resources/icons` and a web app manifest.
- ADR 0005 (translations with react-i18next, bundled).

### Changed

- Settings schema version 2: `language` replaces `showRawValues`; saved version 1 settings fall back to the
  defaults.
- The light design replaces the previous automatic dark colour scheme.

### Removed

- The placeholder start screen and its **Show raw values** switch.

## [0.1.1] - 2026-12-05

### Changed

- Every pull request now ships its own release: version bump, changelog entry, release notes and a draft
  GitHub release are part of the PR, so after the merge only the tag is pushed and the draft is published
  (`docs/agents/pull-requests.md`, `docs/agents/releases.md`, AGENTS.md, PR template with a Release section).
- Every pull request is assigned to the person who requested the task (`gh pr create --assignee`).

### Removed

- The myskill generator config (`.myskill.toml`) and its markers in AGENTS.md and `docs/agents/`; these files
  are maintained by hand.

## [0.1.0] - 2026-12-05

### Added

- Start screen explaining what the app is for, with a **Show raw values** switch that is remembered on the
  device (localStorage, validated on load).
- App stack: React 19, zustand 5, TypeScript 7, Vite 8, Vitest 5 with coverage thresholds, Playwright,
  Biome; Node.js 26.
- Production Content Security Policy (meta tag and header), a default Trusted Types policy and security headers
  for the Cloudflare Workers deployment on https://fingerprint-me.mnrv.cc.
- CI split into Lint, Test, Build (with Playwright), Security (dependency review, audit, signatures, gitleaks,
  zizmor), CodeQL and PR checks (now with commitlint); Dependabot with a 7-day cooldown; CODEOWNERS.
- Pre-commit hook also lint-checks staged files; a test guards the code conventions.
- ADRs 0001–0004, SECURITY.md, README.

### Removed

- The single `CI` workflow, replaced by the split workflows.

[Unreleased]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v1.0.4...v1.1.0
[1.0.4]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v1.0.3...v1.0.4
[1.0.3]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.19.0...v1.0.0
[0.19.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.9.1...v0.10.0
[0.9.1]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.7.2...v0.8.0
[0.7.2]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/AlexisRoe/minerva-fingerprint-me/releases/tag/v0.1.0
