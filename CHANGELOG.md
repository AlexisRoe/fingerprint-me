# Changelog

All notable changes to this project are documented in this file. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.1] - 2026-12-05

### Changed

- Every pull request now ships its own release: version bump, changelog entry, release notes and a draft
  GitHub release are part of the PR, so after the merge only the tag is pushed and the draft is published
  (`docs/agents/pull-requests.md`, `docs/agents/releases.md`, AGENTS.md, PR template with a Release section).
- Every pull request is assigned to the person who requested the task (`gh pr create --assignee`).

### Removed

- The myskill generator config (`.myskill.toml`) and its markers in AGENTS.md and `docs/agents/`; these files
  are maintained by hand.

## [0.1.0] - 2026-12-05

### Added

- Start screen explaining what the app is for, with a **Show raw values** switch that is remembered on the
  device (localStorage, validated on load).
- App stack: React 19, zustand 5, TypeScript 7, Vite 8, Vitest 5 with coverage thresholds, Playwright,
  Biome; Node.js 26.
- Production Content Security Policy (meta tag and header), a default Trusted Types policy and security headers
  for the Cloudflare Workers deployment on https://fingerprint-me.mnrv.cc.
- CI split into Lint, Test, Build (with Playwright), Security (dependency review, audit, signatures, gitleaks,
  zizmor), CodeQL and PR checks (now with commitlint); Dependabot with a 7-day cooldown; CODEOWNERS.
- Pre-commit hook also lint-checks staged files; a test guards the code conventions.
- ADRs 0001–0004, SECURITY.md, README.

### Removed

- The single `CI` workflow, replaced by the split workflows.

[Unreleased]: https://github.com/AlexisRoe/fingerprint-me/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/AlexisRoe/fingerprint-me/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/AlexisRoe/fingerprint-me/releases/tag/v0.1.0
