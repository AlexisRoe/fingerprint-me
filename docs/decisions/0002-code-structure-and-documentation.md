# 0002: Code structure by domain and kind, enforced by a test

- Status: accepted
- Date: 2026-12-05

## Context

AGENTS.md describes where code lives and how it is documented. Rules that are only written down drift as soon
as the first file is placed differently, especially when much of the code is written by agents. e-ink-sudoko
solved this with a test that guards the conventions (its ADR 0006).

## Decision

- Code is organized by domain (`home/`, `settings/`, …), then by kind inside the domain: `components/<name>/`,
  `hooks/`, `services/`, `store/`, `types/`, `constants/`, `schema/`, `utils/`, `errors/`, … Route screens
  (`*.view.tsx`) sit at the domain root. `app/app.component.tsx` is the composition root that wires stores
  into React context.
- Views and components only render: they never import services, stores, contexts or schemas directly but go
  through a hook.
- Every type, interface and property carries a JSDoc comment.
- `src/test/code-conventions.test.ts` enforces placement, co-located tests, hook-only access to logic and the
  JSDoc rule. It parses the sources with `rolldown/utils` (a dev dependency already pulled in by Vite).

## Consequences

- A misplaced file or an undocumented type fails `npm run check`, so reviews don't have to catch it.
- New kinds of files need a line in the test's `ROLE_FOLDERS` table.
