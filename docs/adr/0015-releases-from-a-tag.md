# 0015: A release for every change to the app, published from its tag

- Status: accepted
- Date: 2026-12-25

## Context

Every merged pull request was a release, also when it only touched documentation or a workflow. Each one needed an entry
in `CHANGELOG.md`, release notes with the same content, and a draft on GitHub that someone had to keep in step and
publish by hand. minerva-ui-lib publishes from the tag and has no second changelog. The owner decided on 25 December 2026
to work the same way ([spec 0002](../specs/0002-formatting-releases-workflows-docs.md)).

## Decision

- **Only a change to the app gets a release.** `scripts/release/release-rules.ts` decides by the changed files, and a
  pull request check enforces it in both directions: no release without a reason, and no change to the app without one.
- **Pushing the tag `vX.Y.Z` publishes `docs/releases/vX.Y.Z.md`** as the GitHub release. There are no drafts.
- **`CHANGELOG.md` is gone.** The release notes had every version already.
- **Tag rules on GitHub:** only the admin role creates `v*` tags, and nobody moves or deletes one.
- **The deployment stays independent of the tag:** Cloudflare deploys every push to `main`.

## Consequences

- The site can be a few minutes ahead of its GitHub release, until the tag is pushed.
- The check trusts titles that start with `style:`, `test:` or `docs:`. Whether such a title is true is up to the review.
- Dependabot's updates reach visitors without a version of their own. The next release names them.
- The job that publishes can write to the repository, so it runs no code from it.
