# Releases

Every change merged into `main` is a release: a version tag, a `CHANGELOG.md` entry, release notes in the repo
and a GitHub release. Users read what changed in one place, and every version can be checked out by its tag.

The release is prepared **inside the task's pull request** ([pull-requests.md](pull-requests.md)): version
bump, changelog, release notes and a draft GitHub release are reviewed together with the change. After the
merge, only the tag is created and the draft is published.

## In the pull request

1. **Version** per [semver](https://semver.org/): `fix` -> patch, `feat` -> minor, breaking change (`!`) ->
   major (before 1.0.0 a breaking change bumps the minor version); other types -> patch. Count from the latest
   published release (`gh release list`).
2. **`package.json`**: `npm version X.Y.Z --no-git-tag-version` (also updates `package-lock.json`).
3. **`CHANGELOG.md`** per [Keep a Changelog](https://keepachangelog.com/en/1.1.0/): move the `[Unreleased]`
   entries under `## [X.Y.Z] - YYYY-MM-DD` (sections `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`,
   `Security`; date = the day the PR is ready to merge) and update the links at the bottom:

   ```markdown
   [Unreleased]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/vX.Y.Z...HEAD
   [X.Y.Z]: https://github.com/AlexisRoe/minerva-fingerprint-me/compare/vPREVIOUS...vX.Y.Z
   ```

4. **Release notes** in `docs/releases/vX.Y.Z.md` (template below).
5. `npm run check`, commit, push.
6. **Draft release** (creates no tag; only maintainers see it):

   ```bash
   gh release create vX.Y.Z --draft --target main --title "vX.Y.Z" --notes-file docs/releases/vX.Y.Z.md
   ```

   Keep it in sync with later commits: `gh release edit vX.Y.Z --notes-file docs/releases/vX.Y.Z.md`.

Dependabot PRs carry no release of their own; the next task PR includes their changes in its changelog entry,
or a separate `docs/release-vX.Y.Z` PR releases them when asked.

## After the merge

Tag the merge commit on an up-to-date `main`, push the tag, and publish the draft:

```bash
git switch main && git pull --ff-only
git tag -a vX.Y.Z -m "vX.Y.Z"
git push origin vX.Y.Z
gh release edit vX.Y.Z --verify-tag --draft=false --latest
```

Then check `gh release view vX.Y.Z` (not a draft, tag points at the merge commit: `git rev-list -n 1 vX.Y.Z`).

Never move, delete or re-push an existing tag; a broken release is fixed by the next patch version.

## Release notes template

```markdown
# Minerva: fingerprint me vX.Y.Z

<one or two sentences: what this release brings and for whom>

## Upgrade
<commands to update, migrations, breaking changes; "Nothing to do" is a valid answer>

## Highlights
### <change>
<what it does for the user, links to docs>

## Verification
<`npm run check` result and the manual checks done>
```
