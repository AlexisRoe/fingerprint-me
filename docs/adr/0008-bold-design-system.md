# 0008: "Bold" design system with aligned, equal-size grids

- Status: superseded by [0013](0013-minerva-ui-lib-design.md)
- Date: 2026-12-06

## Context

Issue #10 asks for the "Fingerprint Inspector — Bold" design: cream, ink and orange, square borders, hard
offset shadows and large condensed uppercase headings. It also asks for a fully responsive layout where grids
line up, every card of a grid has the same size and text set in several columns lines up. Data, logic and
texts stay as they are. The old design used rounded, white cards with Overpass, and its signal cards grew with
their content, so cards in one row had different heights and an opened card left a hole in the grid.

## Decision

- **Tokens only.** `src/app/tokens.css` holds the new palette (cream `#f2eee8`, surface `#fdfbf7`, ink
  `#141414`, accent `#ff4b1a`), 2px ink borders, radius 0 and offset shadows. Small orange text on light
  backgrounds uses `--fpm-color-accent-text` (`#c2380c`), so text pairs meet WCAG AA. The focus ring uses
  the same colour; on the orange footer it switches to ink.
- **One font family for headings, labels and body:** `@fontsource-variable/archivo` (self-hosted, pinned)
  with its width axis. 62% width gives the condensed display headings, 112% the card titles and 125% the
  small labels. Overpass Mono stays for values and IDs. This replaces `@fontsource-variable/overpass`, so the
  number of font packages stays the same.
- **Subgrid alignment for signal cards.** A closed card spans three rows of the explorer grid (name, value,
  ratings) and passes them down through `h3` and the toggle button as a subgrid. Cards in one row therefore
  share their row heights. Names reserve two lines and hyphenate, and values are clamped to two lines while
  closed, so cards in different rows match too. An open card spans the full width and shows the full value.
- **Dense packing.** `grid-auto-flow: row dense` lets the closed cards after an open card fill the row it
  would leave half empty. This places those cards before the open card visually, while Tab order follows the
  document. The issue's mockup shows this behaviour, so the trade-off is accepted.
- **Four breakpoints.** Phone (≤600px), tablet (≤1024px), desktop and wide (≥1440px). The wide breakpoint
  raises `--fpm-size-content` to 100rem and shows signal cards and checks in 4 columns. Between 1440px and
  1799px those cards are narrow, so a media range tightens their padding and name size. A container query
  would be more direct, but containment stops the card from being a subgrid.
- **Other grids.** "What it means" and the consistency checks use `grid-auto-rows: 1fr`, so all their cards
  are as tall as the tallest. The protection ladder is one grid with a subgrid per rung, so its columns line
  up on every rung.
- **Dark bands.** "How this page works", "How you type and move" and "What it means" are full-width ink
  sections with their content in an inner, width-limited wrapper; cards inside them stay light.
- **Proof.** `e2e/layout.spec.ts` measures the rendered page at 390, 768, 1280, 1440 and 1920 pixels. It checks column
  counts, equal card sizes, aligned names, values and bars, the open card filling the width without a hole,
  and the aligned columns of the other sections.

## Consequences

- New components use the tokens and the square card language (`--fpm-border-default`, `--fpm-radius`,
  `--fpm-shadow-*`). Grids that show cards give them equal rows.
- A closed signal card can hide the end of a very long value (for example a WebGL renderer string). Opening
  the card shows it in full, and screen readers always read the full value.
- Highlighting single words in orange, as the mockup does, would need markup in the translations. It is left
  out until texts may change.
