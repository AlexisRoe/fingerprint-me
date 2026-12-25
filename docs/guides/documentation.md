# Documentation

Document **what something is for and how to use it**, so that a person or an AI can judge whether the code does what it should without reading it. Never describe the implementation, or what the types already say.

## Comments in code

- **Everything that is exported** says what it represents or does and why, when to use it, and what to expect: the result in each situation, errors and when they come, side effects.
- **Every type and interface, exported or not, every property and method signature,** every component prop and every field of every union variant has its own JSDoc comment. Name inline object types instead of nesting them. `src/test/code-conventions.test.ts` checks this.
- **Never describe the inner structure** (steps, loops, calls), and never repeat the types. Document a parameter only when it means more than its type says: unit, format, range, default.
- **Functions that are not trivial** have an example. Link outside libraries with `@see <url>`.
- **Comments inside a function** only explain why something surprising is done, never what.

## Markdown

- **One fact, one place.** Link to it instead of repeating it.
- **Write for people who read it for the first time:** short sentences, plain words, the result first.
- **Links between documents are checked** by `scripts/documentation/markdown-links.test.ts`: files, folders and headings.
- **A decision** about architecture or tools that is hard to reverse gets an ADR: copy `docs/adr/0000-template.md` and take the next free number. An accepted one is not rewritten. A new one replaces it, and both link to each other. Add it to the list in the [README](../../README.md#decisions).
- **Keep current what your change touches:** the README, [the edge](../edge.md), the [threat model](../security/threat-model.md), comments.

## Examples

```ts
// Bad: restates the types and describes the internals
/**
 * Takes a string id, loops over the tasks and returns a Task or undefined.
 * @param {string} id - the id
 */

// Good: intention and contract
/**
 * Finds the task a reminder belongs to.
 * Returns `undefined` when the task was deleted in the meantime; callers should then drop the reminder.
 * @example
 * const task = findTaskForReminder(reminder.taskId);
 * if (!task) cancelReminder(reminder);
 */
```

```ts
// Bad: says what the code does
// increment retries
retries++;

// Good: says why
// The provider rate-limits bursts; back off before the third attempt instead of failing the import.
```
