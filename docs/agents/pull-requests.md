# Pull requests

A reviewer, human or AI, must be able to check the work from the description alone. Fill in every section; the
PR checks workflow fails when one of the first four is missing. Update the description whenever a later commit
adds to the PR. The title is the header of the first commit (Conventional Commits).

**A pull request ships its own release.** When the task is done, the PR already contains the version bump, the
`CHANGELOG.md` entry, the release notes and a **draft** GitHub release, so a merged PR is a finished release:
after the merge only the tag is pushed and the draft is published
([docs/agents/releases.md](releases.md)).

## Before opening the PR (or before asking for the merge)

1. The task is done and proven: `npm run check` passes.
2. Pick the version per [semver](https://semver.org/) from the PR's commits: `fix` -> patch, `feat` -> minor,
   breaking change (`!`) -> major (before 1.0.0: minor); anything else (`docs`, `build`, `ci`, `chore`,
   `refactor`, `test`, `perf`, `style`) -> patch. Take the next version after the **latest published
   release** (`gh release list`), not after another open PR.
3. Add the release to the PR (details and template in [releases.md](releases.md)):
   - bump `version` in `package.json` with `npm version X.Y.Z --no-git-tag-version` (updates the lockfile too);
   - `CHANGELOG.md`: move the `[Unreleased]` entries under `## [X.Y.Z] - YYYY-MM-DD` and update the links;
   - write `docs/releases/vX.Y.Z.md`;
   - run `npm run check` again and commit it with the task (one task, one commit) or, when the task commit is
     already pushed, as `docs(release): prepare vX.Y.Z changelog and release notes`.
4. Create the **draft** release from the notes; a draft creates no tag and is invisible to users:

   ```bash
   gh release create vX.Y.Z --draft --target main --title "vX.Y.Z" --notes-file docs/releases/vX.Y.Z.md
   ```

5. Open the PR, **assigned to the person who requested the task** (see [Assignee](#assignee)), and fill in
   the description below, including the **Release** section:

   ```bash
   gh pr create --base main --assignee <requester-login> --title "<first commit header>" --body-file <file>
   ```

When a later commit changes what the PR does, update the changelog entry, the release notes and the draft
(`gh release edit vX.Y.Z --notes-file docs/releases/vX.Y.Z.md`) in the same push.

If another PR claims the same version and is merged first, merge `main` into this branch, take the next free
version, and rename the draft (`gh release edit vX.Y.Z --tag vX.Y.Z+1 --title "vX.Y.Z+1"` with the new number)
along with the changelog, notes file and `package.json`.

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
- Version: vX.Y.Z (<patch | minor | major>, because <commit types>)
- Changelog: `CHANGELOG.md` section `[X.Y.Z]`; notes: `docs/releases/vX.Y.Z.md`
- Draft release: <URL of the draft from `gh release view vX.Y.Z --json url`>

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
- **Release**: the reviewer checks that the version matches the commit types and that the notes describe what
  the PR actually does.
