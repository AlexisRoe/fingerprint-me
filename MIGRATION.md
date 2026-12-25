# Migration to minerva-ui-lib

Replaces the app's own "Bold" design ([ADR 0008](docs/decisions/0008-bold-design-system.md)) with the components, layouts and design of [`minerva-ui-lib`](https://github.com/AlexisRoe/minerva-ui-lib).

**Status:** the library changes L1 to L6 are merged and released as `v0.8.0`. The app is migrated in release 1.1.0. Release 1.2.1 replaces the app's own icon tile and card surface with parts of `v0.9.0`.

**Library version:** the inventory was made against `v0.2.0`, the migration uses `v0.8.0`.

**Changed during the migration:**

- `ReportActions` stay in the footer instead of moving into a section of their own.
- Test hooks are `data-testid`, because the library already uses `data-slot`.
- The emoji signal inherited its font weight from the page, so the new design changed the browser ID. It now sets its own text styles, and the ID is the same as before.
- The language menu opened by keyboard focuses the first language, not the current one, as every menu of the library does.
- `HowItWorks` has no `StepNumeral`: its three items are not steps.

---

## 1. Decisions

| Topic | Decision |
| --- | --- |
| Layout type | **Website** (DESIGN.md section 3: people read it): `SiteNav`, `Section` bands, `SiteFooter`, `GridRails` |
| Ground | **Paper** everywhere. Midnight is only for examining a suspicious email, and grounds are never mixed |
| App CSS | **Tailwind, for layout only**. A new ADR replaces 0008, and the CSS section of `AGENTS.md` is rewritten |
| npm cooldown | **`min-release-age-exclude=minerva-ui-lib`** in `.npmrc`, with an ADR. The library's own dependencies still wait 7 days; the last one, `@base-ui/react` 1.10.0, is old enough from 25 Dec |
| Logo | **Minerva owl + app name**. Favicons and app icons are regenerated |

### What visibly changes

- **The four dark bands go** (How it works, Behaviour, Meaning, Under the hood). `SectionRule` separates sections instead.
- **Orange and green go.** Check outcomes, the human/automated verdict and signal sources are told apart by words, icons and badge style. The library never uses colour for a verdict.
- **Fonts:** Inter and Roboto Mono replace Archivo and Overpass Mono. No condensed uppercase headings.
- **Width:** at most 1280px (now up to 1600px). Signal cards and checks show 3 columns on wide screens, not 4.
- **Phones get a menu.** Today the section links are hidden there; `SiteNavMenu` puts them in a drawer.

---

## 2. Inventory

Status: **direct** = direct replacement (composing library parts counts) · **extend** = library needs extending · **missing** = missing in library · **app** = stays in app · **removed** = no longer needed. `L1` to `L6` refer to section 3.

### Components

| App component | Used in | Library equivalent | Status | Notes |
| --- | --- | --- | --- | --- |
| `App` shell | `main.tsx` | `MinervaProviders`, `GridRails`, `SectionRule` | direct | Brings toasts, the error page and `CSPProvider`. The app's store contexts stay |
| `SiteHeader` | `App` | `SiteNav*`, `NavigationMenu`, `Logo` | extend | L1: `#section` links are refused today |
| Skip link in `SiteHeader` | `SiteHeader` | `SkipLink` | direct | `targetId={MAIN_CONTENT_ID}`, text from the app |
| `LanguageSwitcher` | `SiteHeader` | `DropdownMenu` + `DropdownMenuRadioGroup`, `IconButton` | direct | Removes the hand-written keyboard and outside-click code. Radio items need `closeOnClick` |
| `LanguageIcon` | `LanguageSwitcher` | `GlobeIcon` | direct | Component deleted |
| `FlagIcon` | `LanguageSwitcher` | none | removed | The language menu shows names only, at the owner's request |
| `SiteFooter` | `App` | `SiteFooter`, `SiteFooterAside`, `Link` | direct | Holds build line and disclaimer. No `SiteFooterNav`, so its grid is reduced to one column |
| `Disclaimer` | `SiteFooter` | `Popover*`, `PopoverClose` | direct | `side="top"`. Removes the focus and outside-click code |
| `Toast` + `useToast` | `ReportActions` | `toast.add()` with the `Toaster` | direct | Both deleted. `TOAST_DURATION_MS` becomes the Toaster's `timeout` |
| `ReportActions` | `SiteFooter` | `Button` | direct | Moves from the orange band into a closing `Section` |
| `Hero` | `HomeView` | `Section`, `Container`, `Heading size="display"`, `Text`, `Link` + `buttonVariants` | extend | L1 for the links, L5 for the phone size. Holds the page's one primary action |
| `IdCard` | `Hero` | `StatCard*`, `DescriptionList` | missing | L3 for the power bar. Keeps `aria-busy` and `aria-live` |
| `FingerprintDrawing` | `IdCard`, `LoadingOverlay` | none | app | It draws the visitor's ID, so it is the app's subject. Moves to library colours |
| `LoadingOverlay` | `App` | none | app | Tied to the first reading, with `inert` and a minimum time. Moves to library colours |
| `HowItWorks` | `HomeView` | `FeatureCard*`, `StepNumeral` | direct | Same pattern as the library's website example. L4 for the opening |
| `Meaning` | `HomeView` | `FeatureCard*` | direct | The accent edge goes. L4 for the opening |
| `ProtectLadder` | `HomeView` | `StepNumeral`, `Heading`, `Text`, `Separator` | missing | L3 for the strength bar. The `<ol>` and its grid stay in the app |
| `SignalExplorer`: search | `HomeView` | `Field`, `FieldLabel`, `SearchField` | direct | The clear button is built in; its name comes from L2 |
| `SignalExplorer`: source, category | `HomeView` | `ToggleGroup`, `ToggleGroupItem`, `Badge` | direct | Pressing the active item empties the group; ignore that, so one filter stays on |
| `SignalExplorer`: sort | `HomeView` | `Select*` | direct | Replaces a native `<select>`, so tests using `selectOption` change |
| `SignalExplorer`: no results | `HomeView` | `EmptyState*`, `Button` | direct | |
| `SignalCard` | `SignalExplorer` | `Collapsible*`, `Badge`, `DescriptionList`, `Link` | missing | L3 for the ratings. Composition stays in the app, with the subgrid that aligns the cards |
| `SignalCard`: all data | `SignalCard` | nested `Collapsible`, `ScrollArea`, `UntrustedText` | direct | Raise `maxLength`: the default cuts at 300 characters, and this panel promises everything |
| `StrengthDots` | `SignalCard` | none | missing | L3 with `segments={5}`. Component deleted. The words go into `sr-only` text, because it sits inside a button |
| `GpuTimingCard` | `HomeView` | `Card*`, `InfoFlag`, `Button`, `Spinner`, `Alert` | direct | "Experimental" becomes the `InfoFlag`; a failed test an `Alert` |
| `BehaviourDemo`: panels, verdict | `HomeView` | `Card*`, `DescriptionList` | direct | The verdict is words only, no colour |
| `BehaviourDemo`: form parts | `HomeView` | `Field*`, `Input`, `Checkbox`, `Button` | direct | Check that the key handlers still get every event |
| `BehaviourDemo`: pointer area | `HomeView` | none | app | A measuring surface for this demo only |
| `CheckList` | `HomeView` | `Card*`, `Badge`, `icons` | direct | Icons replace the ✓ ! i – symbols. A mismatch gets the strongest badge |
| `UnderTheHood` | `HomeView` | `FeatureCard*` | direct | L4 for the opening |
| `FurtherReading` | `HomeView` | `Link`, `Text`, `Separator` | direct | `Link` adds `noopener noreferrer`; keep `target="_blank"` |

### Styles, literals and packages

| Item | Where | Replacement | Status | Notes |
| --- | --- | --- | --- | --- |
| `tokens.css` | whole app | `minerva-ui-lib/styles.css` | direct | Deleted. Timings of the drawing and the overlay move next to those components |
| 24 `*.component.css` files | every component | Tailwind layout classes | direct | Deleted, except the ridge animation of `FingerprintDrawing` |
| Repeated section title + lead | 7 sections | none | missing | L4 |
| Native `<meter>` styling | `IdCard`, `ProtectLadder` | none | missing | L3 |
| Inline `style` | `FingerprintDrawing` only | none | app | Sets the delay of each ridge |
| Literal colours | `canvas-signal.service.ts` | none | app | **Never change:** they are measurement input and part of the ID |
| Literal colours | `index.html`, `site.webmanifest` | value of Paper | app | These files cannot read tokens |
| `@fontsource-variable/archivo`, `@fontsource/overpass-mono` | `app.component.tsx` | library fonts | direct | Uninstalled. They are the only third-party UI packages |
| `createI18n` | `main.tsx`, tests | `createI18n` from `/i18n` | extend | L2. Texts move from namespace `translation` to `app`. The app's file stays as a thin wrapper |
| `cx` | several | none | app | The library does not export its `cn` |

---

## 3. Library changes

| ID | Change | Pull request | Priority | Without it |
| --- | --- | --- | --- | --- |
| L1 | `SafeLink` accepts links within the page | [#90](https://github.com/AlexisRoe/minerva-ui-lib/pull/90) | **Blocker** | Write `/#signals`. Works only while the app lives at `/`, and reloads if the address has a query |
| L2 | German and Spanish `ui` strings | [#89](https://github.com/AlexisRoe/minerva-ui-lib/pull/89) | **Blocker** | Screen readers hear "Clear search", "Menu", "Notifications" in English |
| L3 | New `Meter` | [#91](https://github.com/AlexisRoe/minerva-ui-lib/pull/91) | **Blocker** | Misuse `Progress`, which announces a running task |
| L4 | New `SectionHeader` | [#93](https://github.com/AlexisRoe/minerva-ui-lib/pull/93) | Useful | A shared component in the app |
| L5 | `Heading` steps down on phones | [#92](https://github.com/AlexisRoe/minerva-ui-lib/pull/92) | Useful | `max-sm:text-h3` by `className`, as the library's own example does against its own rule |
| L6 | Fewer required peer packages | [#94](https://github.com/AlexisRoe/minerva-ui-lib/pull/94) | Useful | npm installs `react-router` and `@tanstack/react-query`, which this app never uses |

### L1: `SafeLink` (also `Link`, `NavigationMenuLink`, `SiteFooterLink`)

No new prop. `checkLinkTarget` also accepts `#` followed by an id:

```ts
| { kind: 'fragment'; href: string; external: false }   // "#signals"
```

Still refused: a bare `#`, control characters, and everything refused today. Needs hostile-input tests and a line in the threat model.

### L2: `ui.de.ts` and `ui.es.ts`

No new API. Both satisfy `UiStrings`, so a missing key is a type error, and are registered in `uiStrings`.

### L3: `minerva-ui-lib/components/meter`

A measured value on a fixed scale, on Base UI's `Meter`. Same shape and colours as `Progress`: `foreground` on `toggle-track`, no colour by value.

```tsx
export type MeterProps = ComponentProps<typeof MeterPrimitive.Root> & {
  value: number
  min?: number                 // default 0
  max?: number                 // default 100
  /** Draws this many equal steps instead of one bar. */
  segments?: number
  format?: Intl.NumberFormatOptions
  locale?: Intl.LocalesArgument // default: the app's language
  getAriaValueText?: (formatted: string, value: number) => string
}
export function Meter(props: MeterProps): ReactElement
export function MeterLabel(props: MeterLabelProps): ReactElement
export function MeterValue(props: MeterValueProps): ReactElement
```

```tsx
<Meter value={98} aria-label="Protection: 98 of 100" />
<Meter value={3} max={5} segments={5} aria-hidden="true" />
```

It must be able to render as `<span>` (through `render`, track included), because the signal card shows it inside a button. Filled steps must stay visible in forced-colours mode.

### L4: `minerva-ui-lib/minerva/section-header`

The library's website example already builds this by hand, as `Opening`.

```tsx
export type SectionHeaderProps = Omit<ComponentProps<'div'>, 'title'> & {
  title: ReactNode
  titleId?: string              // for aria-labelledby on the Section
  level?: 2 | 3                 // default 2
  eyebrow?: ReactNode           // shown as an EyebrowPill
  align?: 'center' | 'start'    // default 'center'
  children?: ReactNode          // the supporting sentence
}
```

### L5: `Heading`

```tsx
/** Steps the size down on narrow screens: display to h2 to h3, h2 to h3. @default false */
stepDown?: boolean
```

### L6: peer packages

- Mark `react-router` optional; only `/router` imports it.
- Mark `@tanstack/react-query` optional too. That needs `/app` to stop importing it: `/query` exports a `QueryProvider`, and `MinervaProviders` loses `queryClient`. This **breaks** apps that pass `queryClient`; `QueryProvider` takes the client instead.

**Not proposed:** coloured badges for sources or outcomes (against DESIGN.md section 5), an expandable signal card (one use, one app), and a wider `Container` (the rails depend on it).

---

## 4. Risks to check during the migration

- **The fingerprint ID must not change.** Tailwind's reset and the new fonts could affect DOM measurements such as the emoji signal. Compare the ID and every raw value in the same browser before and after.
- **CSP.** The app's policy is stricter than the library's (`img-src` without `data:`, `trusted-types default`). Keep it; don't loosen it to make something work.
- **Vite.** Add only `tailwindcss()` to the existing config. `defineMinervaConfig` would bring a second set of headers beside `deployment.config.ts` and `public/_headers`.
- **Tests.** All 10 e2e specs and 12 unit test files mention `fpm-`. Move selectors to roles or `data-slot`. In `layout.spec.ts` the wide column counts and the dark band test change because the design does; the equal-size and alignment tests stay.
- **Bundle size.** Record JS and CSS size before and after.

---

## 5. Order of work, once approved

1. **Library:** merge L1 to L6 and publish a new release.
2. **Setup:** `.npmrc` exemption, packages, Tailwind plugin, `data-ground="paper"`, providers, i18n, ADRs, `AGENTS.md`.
3. **Frame:** header, footer, language menu, disclaimer, toast, logo and icons.
4. **Sections:** Hero and ID card, then the text sections, checks, GPU timing and behaviour.
5. **Explorer:** filters and signal cards, the hardest part.
6. **Clean-up:** delete `tokens.css`, old CSS, fonts and unused helpers; new README screenshots; release as described in `docs/agents/releases.md`.

Old and new styles can live side by side during steps 2 to 5, so each step can be reviewed alone.

---

## 6. Done when

- `npm run check` and `npm run e2e` pass.
- The ID and raw values match those from before the migration, in the same browser.
- The page works by keyboard and at 320px in English, German and Spanish.
- The production build runs in the browser without CSP errors.
