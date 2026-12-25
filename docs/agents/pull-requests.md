# Pull requests

A reviewer, human or AI, must be able to check the work from the description alone. Fill in every section; the
PR checks workflow fails when one of the first four is missing. Update the description whenever a later commit
adds to the PR. The title is the header of the first commit (Conventional Commits).

**A pull request that changes the app ships its own release:** the new version and its notes are part of it. After the
merge, only the tag is pushed ([releases.md](releases.md)).

## Before opening the PR (or before asking for the merge)

1. The task is done and proven: `npm run check` passes.
2. Run `npm run check:release`. It says whether the app changed, so that a new version is due. If so, raise the version
   and write the notes ([releases.md](releases.md)), in the task's commit or, when that is already pushed, as
   `docs(release): prepare vX.Y.Z`.
3. Open the PR, **assigned to the person who requested the task** (see [Assignee](#assignee)), and fill in
   the description below, including the **Release** section:

   ```bash
   gh pr create --base main --assignee <requester-login> --title "<first commit header>" --body-file <file>
   ```

When a later commit changes what the PR does, update the release notes in the same push. If another PR with the same
version is merged first, merge `main` into this branch and take the next free version.

## Assignee

The person who requested the feature or fix is assigned to the PR, so it shows up in their GitHub queue and
they know it is waiting for their review and merge.

- Task from a GitHub issue: the issue's author (`gh issue view <n> --json author -q .author.login`).
- Task given directly in the agent session: the GitHub user running the session, `--assignee @me`
  (check with `gh api user -q .login`).
- Requested by someone else on their behalf: that person's login, if it is named; otherwise ask instead of
  guessing.
- A PR opened without an assignee is fixed with `gh pr edit <n> --add-assignee <login>`.

## Description template

```markdown
## Task
<the original task, quoted in full, or the issue link plus its text>

## Implemented
- <every task and sub-task done, including follow-ups added during the work>
- <what exactly changed: behaviour, modules / files, public API, configuration>
- <what was deliberately left out, and why>

## Proof
| Requirement                          | Proven by               |
| ------------------------------------ | ----------------------- |
| <acceptance criterion from the task> | <test name(s) or check> |

## How it was verified
- `npm run check`: <result, e.g. "142 passed, lint clean">
- <manual checks: steps taken, screenshots for UI changes>

## Release
<vX.Y.Z (patch | minor | major, because ...) and `docs/releases/vX.Y.Z.md`, or "None" and why>

## Security and risks
<threats considered, mitigations, breaking changes, migrations; "None" is a valid answer>
```

## Writing it well

- **Task**: quote, don't paraphrase. If the task changed during the work, add the change with who asked for it.
- **Implemented**: concrete, so a reviewer knows where to look: "`tasks.service.ts`: `completeTask` rejects
  already-completed tasks with `TaskAlreadyDoneError`", not "improved task handling".
- **Proof**: one row per acceptance criterion; every row names at least one test. A criterion without a test
  is not done.
- **How it was verified**: the exact commands and their result, plus anything checked by hand.
- **Release**: the reviewer checks that the version fits the change and that the notes describe what the PR
  actually does.
