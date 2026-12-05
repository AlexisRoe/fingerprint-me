<!-- myskill:begin documentation content=71e1e509bab8 template=71e1e509bab8 -->
# Documentation examples

The rule: document the intention and the contract, never the implementation or what the types already say.

## TypeScript (TSDoc / JSDoc)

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

## Inline comments

```ts
// Bad: says what the code does
// increment retries
retries++;

// Good: says why
// The provider rate-limits bursts; back off before the third attempt instead of failing the import.
```
<!-- myskill:end documentation -->
