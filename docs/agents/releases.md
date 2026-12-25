# Releases

One file for each version, `docs/releases/vX.Y.Z.md`. When its tag arrives on GitHub, the
[release workflow](../../.github/workflows/release.yml) publishes the file as the GitHub release. These files are the
changelog; there is no second one ([ADR 0015](../decisions/0015-releases-from-a-tag.md)).

A release does not deploy anything: Cloudflare deploys every push to `main`.

## When

`npm run check:release` compares the branch with `main` and says whether a release is due. The pull request check
`Release when the app changes` does the same.

| Changed | Release |
| --- | --- |
| `src/`, `edge/`, `public/`, `index.html`, `vite.config.ts`, `wrangler.jsonc`, or `dependencies` in `package.json` | Yes |
| Only tests, fixtures or `src/test/` within these | No |
| Anything else: `docs/`, `.github/`, `e2e/`, `scripts/`, tool settings, `devDependencies` | No |
| The title starts with `style:` or `test:`, or with `docs:` because only comments changed | No |
| Dependabot is the author | Not required. The next release names the update |

The check trusts the title. The reviewer makes sure that a `style:`, `test:` or `docs:` title is true.

## Which version

| Change | Version |
| --- | --- |
| Someone who runs their own copy must change something (`!` in the title) | major |
| Something new (`feat`) | minor |
| Anything else that changes the app | patch |

The highest one counts, from the version on `main`.

## Prepare, in the pull request of the task

1. `npm version X.Y.Z --no-git-tag-version` raises the version in `package.json` and `package-lock.json`.
2. Copy [`TEMPLATE.md`](../releases/TEMPLATE.md) to `docs/releases/vX.Y.Z.md` and fill in every section.
3. Run `npm run check:release`.

## Release, after the merge

The tag belongs on the commit on `main`, never on the branch.

```bash
git fetch origin main
git switch --detach origin/main
npm run check:release -- vX.Y.Z
git tag -a vX.Y.Z -m "vX.Y.Z"
git push origin vX.Y.Z
```

Then watch the workflow, and look at the result:

```bash
gh run list --workflow release.yml --branch vX.Y.Z   # repeat until the run for this tag appears
gh run watch <id> --exit-status
gh release view vX.Y.Z
```

A version with a suffix, such as `1.3.0-beta.1`, becomes a pre-release.

## Something is wrong

| Problem | Do |
| --- | --- |
| The workflow failed before the GitHub release existed | Fix the cause. If the tagged commit is fine, run the workflow again. Otherwise release the next patch version |
| The text has a mistake | Correct the file in a pull request, then `gh release edit vX.Y.Z --notes-file docs/releases/vX.Y.Z.md` |
| The version is broken | Release the next patch version, and say so in both texts |

**Never move, delete or push a tag again.** People and tools may already rely on it.
