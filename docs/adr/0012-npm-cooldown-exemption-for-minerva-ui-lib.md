# 0012: minerva-ui-lib is exempt from the npm release-age cooldown

- Status: accepted
- Date: 2026-12-25
- Amends: [0001](0001-ci-and-supply-chain-pipelines.md)

## Context

`.npmrc` sets `min-release-age=7`: npm resolves only versions published at least 7 days ago, so a hijacked
release has time to be found before it reaches this project. The app now takes its interface from
[`minerva-ui-lib`](https://github.com/AlexisRoe/minerva-ui-lib) ([0013](0013-minerva-ui-lib-design.md)), which has
the same owner. A change the app needs from the library would otherwise wait a week after its own review.

## Decision

- `.npmrc` sets `min-release-age-exclude=minerva-ui-lib`. The exemption names this one package, without a pattern.
- **Its dependencies still wait.** A library release that needs a package younger than 7 days cannot be
  installed until that package is old enough. Only the owner can approve an exception, for one install and
  named packages.
- **One exception so far:** on 2026-12-25 the owner approved installing `@base-ui/react` 1.10.0, which
  `minerva-ui-lib` 0.8.0 needs, about 6 hours before its 7 days were over. `@base-ui/utils` 0.6.0 came with it: it
  is an exact dependency from the same release. Both have provenance attestations and passed `npm audit signatures`.
- The other rules stay: exact versions, the lockfile, `npm audit` with registry signatures and the
  install-script policy ([0010](0010-dependency-install-scripts-policy.md)).
- `scripts/install/install-scripts-policy.test.ts` checks the cooldown and that nothing else is exempt.

## Consequences

- If the owner's npm account or the library's release pipeline is taken over, the 7 days no longer protect this
  app. The library is published from its own CI after an approval by hand, and an update here is still a reviewed
  pull request.
- Another exemption needs its own ADR.
