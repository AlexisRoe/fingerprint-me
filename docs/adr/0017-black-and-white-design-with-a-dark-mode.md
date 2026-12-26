# 0017: The black and white design of minerva-ui-lib 1.0.0, with a dark mode that follows the system

- **Status:** Accepted
- **Date:** 2026-12-26
- **Decided by:** AlexisRoe
- **Related:** [minerva-ui-lib#128](https://github.com/AlexisRoe/minerva-ui-lib/issues/128). Amends [0013](0013-minerva-ui-lib-design.md): it replaces the points on the Paper ground and on colours for a verdict, and the value `#f4f4f4`

## Context

`minerva-ui-lib` 1.0.0 has a new look: black, white and square, with colour only for states. It has a real dark mode and brings parts the app had built itself. The app was made for the light grey ground of 0.9.0.

## Options

| Option | For | Against |
| --- | --- | --- |
| A. Stay on 0.10.1 | No work | No more fixes, and a look no other Minerva site has |
| B. 1.0.0, light only | Fewer pictures to check | A bright page at night, although the library does the work |
| C. 1.0.0, with a button for the mode | Visitors decide | One more stored value, on a page that promises to keep almost nothing |
| D. 1.0.0, following the system | Nothing to choose and nothing to store | Who wants another mode here than in the system can't have it |

## Decision

We will take D, because it adds no control and no stored value.

- **`useSystemGround` once, in `App`.** `data-ground="system"` in `index.html` colours the page before the script starts, so nothing flashes and the Content Security Policy stays as it is.
- **The browser ID never depends on the mode.** `display` and `systemColors` follow it and are not part of the ID.
- **The two test pictures of the canvas signal always stand on the light ground.** Their colours are measurement input, are made for white and must not change.
- **One colour for a verdict: "Mismatch" is amber** (`warning`). It is the one result that asks people to look closer. Not red, because a mismatch proves nothing on its own. "Consistent" is not green, because that could sound like "you are safe". Words and icons stay on every badge.
- **The library's hooks replace ours** for the language, the first loading, the build, copying and saving a file. Our hook for media queries is gone, because nothing in the app needs one any more. The app keeps two thin hooks: one remembers the language, one knows when the reading is done.
- **`MetricsComparison` shows the identifying bits.** It needs no `style` attribute. The scale now ends at the visitor's bits or at the largest group, not at a fixed 110 bits.
- **The footer links to every section,** and a test fails for a new section without a link. Its one primary button saves the report as a file.

## Consequences

- **Better:** less code of our own, a page that is readable at night, and a way to keep the report where a browser refuses to copy.
- **Worse:** every change of the look has to be checked twice, on both grounds.
- **Security and privacy:** the headers are the same, and nothing new is stored or sent. The saved report holds the IP address, which the page says beside the button. Its file name has no browser ID.
- **Follow-up work:** GitHub's mark is an SVG in the app, because the library holds no brands.

## Evidence

On 26 December 2026, 1.2.4 and this version were read in the same Chromium and WebKit, in both modes: the same ID each time. Only readings that also change between two visits differed (battery, network), and `display` and `systemColors` between the modes. Firefox could not be started on that computer.

## Review

When visitors ask for a mode of their own, or when the library changes its grounds.
