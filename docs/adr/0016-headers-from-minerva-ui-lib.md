# 0016: The security headers come from minerva-ui-lib

- **Status:** Accepted
- **Date:** 2026-12-25
- **Decided by:** AlexisRoe
- **Related:** [spec 0004](../specs/0004-adopt-the-library.md). Replaces the point "The Content Security Policy does not change" of [0013](0013-minerva-ui-lib-design.md), amends [0014](0014-strict-security-headers.md)

## Context

The app kept its headers in `public/_headers` and a second time in `deployment.config.ts`, for the meta tag. `minerva-ui-lib` has the same values since 0.10.1, as the profile `self-contained`, and can write the file for Cloudflare. The development server sent no headers, so a violation showed up only after a build.

## Options

| Option | For | Against |
| --- | --- | --- |
| A. Keep `public/_headers` | The headers can be read in one file. No update can change them | Two copies here and a third in the library. No headers during development |
| B. Take them from the library | One source, also for development. A stricter profile reaches every site | An update can change the headers |

## Decision

We will take the headers from the library, because the values are the same and it checks them. `defineMinervaConfig` in `vite.config.ts` gets the profile and the rules for `Accept-CH` and caching from `deployment.config.ts`. The build writes `dist/_headers`.

A saved copy, `src/app/config/fixtures/headers.fixture.txt`, holds what the owner decided on. The tests compare the library's values and the built file with it.

## Consequences

- **Better:** the development server sends the policy too. Source maps are made, but `.assetsignore` keeps them from being published.
- **Worse:** the headers exist only after a build. The development server needs port 5173 and stops when it is taken.
- **Security and privacy:** the site sends the same headers as before. The library does not wait 7 days ([0012](0012-npm-cooldown-exemption-for-minerva-ui-lib.md)), so the saved copy is what stops an update from weakening them unnoticed.
- **Follow-up work:** the API's own headers stay in `edge/`. A test keeps its HSTS value equal to the library's.

## Evidence

On 25 December 2026, in Chromium with Vite's development server and 0.10.0: a changed component and a changed style appeared without a reload, the error overlay opened, and the page came back after a restart of the server, without a policy violation.

## Review

When the app needs something from another site, which `self-contained` refuses, or when it leaves Cloudflare.
