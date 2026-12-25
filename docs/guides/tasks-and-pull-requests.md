# Tasks and pull requests

How a task becomes a merged change. For people and agents.

1. **Understand.** Write down what must be true when the task is done, and what could go wrong for security. If two readings lead to different results, ask. If it takes more than a day or touches security, write a [spec](../specs/TEMPLATE.md) first.
2. **Branch** from the current `main`: `type/short-topic` ([commits](commits.md)). Never commit to `main`.
3. **List the cases, then write the tests** ([testing](testing.md)).
4. **Build, and commit often.** Each commit is one step that works and could be undone alone.
5. **Prove it.** `npm run verify` passes. Changes people can see get screenshots.
6. **Prepare the release** if one is due. `npm run check:release` tells you ([releases](../releases/README.md)).
7. **Open the pull request,** assigned to the person who asked for the task ([assignee](#assignee)):

   ```bash
   PR_TITLE="<title>" PR_BODY="$(cat <file>)" npm run check:pr
   gh pr create --base main --assignee <login> --title "<title>" --body-file <file>
   ```

8. **Watch the checks** until they are green: `gh pr checks <number> --watch`. A failure is part of the task. Fix the cause, never the check.
9. **The owner merges.** Don't merge yourself, unless the owner said so for this pull request.
10. **Push the tag** after the merge, if the pull request prepared a release and the task includes it.

An agent that did not write the change can review it first: [Reviewing pull requests](reviewing-pull-requests.md).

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

**Update the description** when a later commit changes what the pull request does, and the release notes with it.

## Size

One pull request does one thing. If the description needs "and also", split it. Say which one builds on which.
