# 0013: The design comes from minerva-ui-lib, with Tailwind for layout

- Status: accepted
- Date: 2026-12-25
- Supersedes: [0008](0008-bold-design-system.md)
- Amended by: [0016](0016-headers-from-minerva-ui-lib.md), which uses `defineMinervaConfig`, and
  [0017](0017-black-and-white-design-with-a-dark-mode.md), which brings the dark mode and a colour for "Mismatch"

## Context

The app had its own design system: tokens, 24 component style sheets, and hand-written popovers, menus and
toasts. `minerva-ui-lib` offers these as tested, accessible components in one design shared by the owner's
projects. Keeping both means maintaining the same things twice.

## Decision

- **Components, tokens, fonts and icons come from `minerva-ui-lib`.** The app composes them and adds no looks of
  its own. What is missing is added to the library, not worked around here.
- **Tailwind for layout only.** The library's style sheet brings Tailwind 4. In the app, classes place things
  (grid, flex, spacing, width); colours and type come from the library's token classes. This replaces the BEM
  style sheets.
- **The Paper ground everywhere** (`data-ground="paper"`), at most 1280px wide, with `SectionRule` between
  sections. The dark bands, the orange accent and the 4-column grids of 0008 are gone.
- **No colour for a verdict.** Check outcomes, person or script and signal sources are told apart by words,
  icons and badge style.
- **Stays in the app:** the fingerprint drawing with its ridge animation (the only component with its own CSS),
  the loading overlay and the pointer area of the behaviour demo.
- **Kept from 0008:** cards of a grid have equal sizes, signal cards share their rows through a subgrid, an open
  card fills the width, and dense packing closes the gap it leaves.
- **Sections differ in layout, not in colour** (since 1.2.0): connected steps, a wide card above small ones, lists
  that start at the left edge, and icons. The one large picture is the visitor's own fingerprint.
- **The Content Security Policy does not change.** `defineMinervaConfig` is not used, because it would add a
  second set of headers beside `public/_headers`. Only the Tailwind plugin joins the Vite config.
- **Tests find elements by role and text.** Where layout tests need a hook, it is a `data-testid`.

## Consequences

- Looks change with a library update, so such a pull request needs new screenshots.
- The colours in `canvas-signal.service.ts` and the `fpm-css-probe` classes are measurement input, not design.
  They must never change with the design.
- `index.html` and `site.webmanifest` cannot read tokens and repeat the value of Paper (`#f4f4f4`).

## Note of 25 December 2026: what the migration showed

The migration plan (`MIGRATION.md`) is done and was deleted. These facts stay useful:

- **The emoji signal sets its own text styles.** It used to inherit the font weight from the page, so the new design
  changed the browser ID. Compare the ID and the raw values in the same browser whenever the page's styles change.
- **The language menu** opened by keyboard focuses the first language, not the current one, as every menu of the library
  does.
- **Not proposed for the library:** coloured badges for sources or outcomes (against its design rules), an expandable
  signal card (one use, one app) and a wider `Container` (the rails depend on its width).
