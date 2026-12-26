<!--
Fill in every section. Write "None" where nothing applies, and say why if it is not obvious.
Title: type(scope): what changes, for example "feat(home): add a menu".
Found a vulnerability? Stop here and use SECURITY.md instead.
-->

## Summary

<!-- Two or three plain sentences: what changes for visitors of the site, and why. -->

## What you have to do

<!--
For the person who merges: steps nobody else can do, such as a setting on GitHub or Cloudflare.
Write "before" or "after the merge" for each. "None" if merging is all.
-->

## Original task

<!-- Quote or link the task as it was given, before any interpretation. -->

- **Issue or spec:** 
- **Task as given:**

  > 

## Work done

<!-- What changed and why. Name the approach you chose, not every file. -->

- 

**Not done, or done differently than asked:** 

**Decisions:** <!-- Link the ADR in docs/adr/ if this is hard to reverse. -->

## Proof

<!--
One row per requirement. Proof is something a reviewer can check: a test name, command output,
a screenshot, a link to a CI run. "Tested locally" or "looks good" is not proof.
Mark anything you could not check as "Not verified" and say why.
Something looks different? Add screenshots, before and after, in English and German, light and dark, at 320px and 1280px.
-->

| Requirement | Proof | Result |
| --- | --- | --- |
| R1: |  | Pass / Fail / Not verified |

<details>
<summary>Commands and their real output</summary>

```
$ 
```

</details>

**Does the new test fail without the change?** <!-- Yes, and how you checked. Or: no test, because ... -->

## Risk

<!--
One short paragraph. Security: untrusted input, headers, dependencies, permissions, workflows. What
could an attacker do now? Privacy: new data that is stored, logged or shown. Breaking changes: which
one, and what does someone who runs their own copy have to do?
-->

## Checklist

<!-- Delete the points that don't apply. Tick the others once they are true: an open box means unfinished work. -->

- [ ] The diff contains only what the task needs
- [ ] All checks pass, and none was skipped, weakened or silenced
- [ ] New or changed behaviour has a test and docs
- [ ] Keyboard use and screen reader text were checked, for interface changes
- [ ] No secrets, real emails or personal data, screenshots included
- [ ] New dependencies are named above, with the reason
- [ ] The version is raised and `docs/releases/vX.Y.Z.md` is written, or no release is due (`npm run check:release`)
