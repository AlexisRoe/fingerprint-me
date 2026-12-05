# 0005: Translations with react-i18next, bundled into the app

- Status: accepted
- Date: 2026-12-05

## Context

The app is public and educational; it must be readable in English (default), German and Spanish. The language
has to switch instantly, be remembered on the device, follow the browser on a first visit and work on phones,
where the header has room for a small flag only. The strict CSP (`connect-src 'self'`) and the promise that
nothing about the visitor leaves the page rule out fetching translations from a third party.

## Decision

- Use **i18next 27 + react-i18next 18** (exact versions). They are the de-facto React i18n libraries, MIT
  licensed, actively maintained, with no runtime dependencies beyond i18next, and support typed keys,
  interpolation and plurals. Requested by the product owner.
- Texts live in `src/i18n/locales/{en,de,es}.json` and are **bundled** (no HTTP backend, no language
  detector plugin): the first render is already translated and the CSP needs no exception.
- English is the reference. `CustomTypeOptions` type-checks every `t()` key against it, and
  `locale-resources.constants.test.ts` enforces identical keys, identical `{{placeholders}}`, no empty strings
  and no markup in all languages.
- Language for a visit: the saved choice (`settings.language`, validated like all stored data) wins; otherwise
  the first supported entry of `navigator.languages` by primary subtag (`de-AT` -> `de`); otherwise English.
  `useLanguage` keeps `<html lang>` in sync.
- i18next's own HTML escaping is off because React escapes every rendered text; texts are never rendered as
  HTML.
- Fonts (Overpass, Overpass Mono, SIL OFL) are self-hosted through the `@fontsource` packages for the same
  reason: no third-party requests.

## Consequences

- Every user-facing text change touches three JSON files; the parity test fails until all three are updated.
- The bundle grows with each language (all texts are loaded); acceptable for three small locales. If many
  languages are added, switch to lazy-loaded chunks from the own origin.
- The settings schema moved to version 2 (`language` replaces the retired `showRawValues`).
