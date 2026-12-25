# Specs

What will be built, and how anyone can check that it is done. Decisions that are hard to reverse go into
[docs/adr](../adr/) as well. New ones start from the [template](TEMPLATE.md).

## Alignment with minerva-ui-lib

The goal: the app and [minerva-ui-lib](https://github.com/AlexisRoe/minerva-ui-lib) share headers, tool settings,
workflows and documentation, and the site gets the strictest headers it can work with.

| Order | Spec | Where | Pull requests |
| --- | --- | --- | --- |
| 1 | [0001 Quick fixes and strict headers](0001-quick-fixes-and-strict-headers.md) | This app | 3 |
| 2 | [0002 Formatting, releases, workflows and documentation](0002-formatting-releases-workflows-docs.md) | This app | 6 |
| 3 | [0003 Header profiles and shared parts in the library](0003-library-header-profiles.md) | minerva-ui-lib | 5 |
| 4 | [0004 Adopt the new library version](0004-adopt-the-library.md) | This app | 2 |

0001 comes first. 0002 and 0003 can run at the same time. 0004 needs 0003 released.

## The rule for all four: no change to the application logic

What the app reads, computes, shows and stores stays the same. Headers, build and tool settings, workflows, tests,
comments and documentation may change.

**How a pull request proves it:**

- **0001 and 0002:** the built JavaScript is the same as before, apart from the stamp with commit and time.
- **0004:** a new library version changes the bundle, so the readings are compared instead: same browser ID, and the same
  value for every signal except `rtt`, `network` and `battery`, which vary from one reading to the next.

Because of this rule, the app keeps its own language detection, settings store, Trusted Types policy and way of showing
check messages, although the library has something similar.

## Decisions by the owner, 25 December 2026

| Question | Decision |
| --- | --- |
| npm or pnpm | Stay with npm. pnpm brings too little for now |
| Code formatting | Take the library's, applied by Biome or a script and never by an agent |
| Releases | Only changes to the app get one. Documentation, workflows, tests and formatting do not |
| `CHANGELOG.md` | Dropped. The release notes in `docs/releases/` replace it |
| Security headers | As strict as possible without losing a function. Different headers for different kinds of apps are fine |
| Application logic | Does not change |
| `preload` in `Strict-Transport-Security` | Dropped, so the app and the library send the same value |
