# 0003: App state in zustand, persisted to localStorage

- Status: accepted
- Date: 2026-12-05

## Context

The app needs to remember a few visitor preferences (e.g. whether raw values are shown) across reloads. The
concept promises that nothing about the visitor is stored or tracked on a server. e-ink-sudoko uses zustand
with IndexedDB, which pays off for large game histories but is more code than a few preferences need.

## Decision

- State lives in zustand stores created per domain (`<domain>/store/<name>.store.ts`, `createStore` +
  `persist`), handed to React through a context set by the composition root, and read through hooks.
- Persistence uses zustand's `createJSONStorage` over **localStorage**, wrapped by
  `shared/utils/safe-storage.utils.ts` so a blocked or full storage never breaks the app.
- Saved data is untrusted: every store validates it on load (`<domain>/schema/`), stores a schema version, and
  falls back to its defaults for invalid, unreadable or unknown-version data.
- Only preferences are persisted, never collected fingerprint values.

## Consequences

- Loading is synchronous, so the first render already shows the saved preferences.
- localStorage is small (about 5 MB) and synchronous; if the app ever needs to store large data, switch that
  store to IndexedDB and record it in a new ADR.
- Changing the shape of persisted data requires bumping the schema version and adding a migration.
