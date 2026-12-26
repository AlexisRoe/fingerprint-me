# Testing

**Think of the cases before you write the feature.** A task is done when a test proves it, not when the code exists.

## 1. List the cases

Write them down before the first line of code, in the spec or the pull request:

| Kind | Ask yourself | Example: the answer of `/api/info` |
| --- | --- | --- |
| **Happy path** | What happens when all goes well? | The card shows address, location and network |
| **Expected errors** | What can go wrong, and what do people see then? | 429 or 500: the server signals have no value, the rest still shows |
| **Edge cases** | Empty, one, very many, very long, the limits (0, 1, max, max + 1)? | A field is `null`. A name has 253 characters |
| **Hostile input** | What would an attacker put here? | A wrong type, broken JSON, markup in a header, a path with `../` |
| **Other ways to use it** | Keyboard, screen reader, 320px, German and Spanish, reduced motion? | The card opens with Enter |

## 2. Write the tests

They fail first. Then build until they pass. A bug starts with a test that shows it.

| What changed | Proof | Where | Run |
| --- | --- | --- | --- |
| A function, hook, service or util | Unit test | `foo.test.ts` next to `foo.ts` | `npx vitest run <file>` |
| What people see and do | Component test with Testing Library | `<name>.component.test.tsx`, `<name>.view.test.tsx` | `npx vitest run <file>` |
| How modules work together | Integration test | `<domain>/<name>.integration.test.ts` | `npx vitest run <file>` |
| The Worker | Test in Node.js | `edge/` | `npx vitest run --project edge` |
| Scripts, git hooks and workflows | Test in Node.js | `scripts/` | `npx vitest run --project tooling` |
| A user flow, the layout, the headers | End-to-end, against the built app | `e2e/` | `npm run e2e` |
| What a screen reader or a weak eye needs | axe on the page in all languages, plus a test for keyboard and focus where they change | `e2e/accessibility.spec.ts` | `npm run e2e` |
| How something looks | Screenshots in English and German, light and dark, at 320px and 1280px, in the pull request | | |

## 3. Rules

- **Name the test after the requirement:** "refuses a token of another reading", not "test 3". The list of tests reads like the specification.
- **Test what people notice.** Find things by role and text, with `userEvent` for what people do. Add a `data-testid` only when neither can name the element.
- **Check the exact error:** its type, message or status, not only that something failed.
- **Replace only the edge of the system:** network, clock, chance, third parties. Never the code you test. The same test always gives the same result.
- **Before you measure the layout** in a browser, wait for the web fonts (`waitForFonts` in `e2e/layout.spec.ts`).
- **A test that searches source text** reads the syntax tree, not the text. Otherwise a new format switches it off without a sound.
- **Never weaken, skip or delete a test** so that it passes. If a test is wrong, say so in the pull request.
- **Invented data only:** addresses from the documentation ranges (`192.0.2.1`, `2001:db8::1`) and `example.com`.

## 4. Tools

- Vitest with Testing Library and jsdom. Import `describe`, `it` and `expect` from `vitest`.
- `it.each` for tables of edge cases and invalid input.
- Moving a file? Also change its path in `vi.mock('...')`. No tool does it for you.
- `npm run check:unused` finds code that nobody uses. An exception in `knip.jsonc` needs its reason.
- `npm run coverage` fails below the limits in `vitest.config.ts`.
