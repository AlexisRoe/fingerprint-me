# Pull requests

A reviewer, human or AI, must be able to check the work from the description alone. The check `Title and description`
fails when the title does not follow Conventional Commits, or when a section of the
[template](../../.github/pull_request_template.md) is missing or empty. Update the description whenever a later commit
adds to the PR.

**The title** becomes the commit on `main`: `type(scope): what changes`, without a full stop. It also decides whether a
release is due ([releases](../releases/README.md#when)).

**A pull request that changes the app ships its own release:** the new version and its notes are part of it. After the
merge, only the tag is pushed ([releases](../releases/README.md)).

## Before opening the PR (or before asking for the merge)

1. The task is done and proven: `npm run check` passes.
2. Run `npm run check:release`. It says whether the app changed, so that a new version is due. If so, raise the version
   and write the notes ([releases](../releases/README.md)), in the task's commit or, when that is already pushed, as
   `docs(release): prepare vX.Y.Z`.
3. Open the PR, **assigned to the person who requested the task** (see [Assignee](#assignee)), with the
   filled-in [template](../../.github/pull_request_template.md) as its description:

   ```bash
   PR_TITLE="<title>" PR_BODY="$(cat <file>)" npm run check:pr
   gh pr create --base main --assignee <requester-login> --title "<title>" --body-file <file>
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

## Writing it well

Start from the [template](../../.github/pull_request_template.md) and write something in every section. "None" is an
answer, with the reason if it is not obvious.

- **Summary**: what changes for visitors, in plain words. If nothing does, say so.
- **What you have to do**: steps only the owner can do, each with "before" or "after the merge".
- **Original task**: quote, don't paraphrase. If the task changed during the work, add the change with who asked for it.
- **Work done**: concrete, so a reviewer knows where to look: "`tasks.service.ts`: `completeTask` rejects
  already-completed tasks with `TaskAlreadyDoneError`", not "improved task handling". Name what was left out, and why.
- **Proof**: one row per requirement, each with a test or something else a reviewer can check. Add the commands with
  their real output. What could not be checked is "Not verified", with the reason.
- **Risk**: security, privacy and breaking changes, and what someone who runs their own copy has to do about them.
- **Checklist**: delete what does not apply and tick the rest once it is true.
