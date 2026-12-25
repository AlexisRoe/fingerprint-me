/**
 * When a pull request needs a release, and when a release is complete (ADR 0015). Pure rules over text;
 * `check-release.ts` feeds them from git. How to release: docs/releases/README.md.
 */
import { unfilledSections, withoutComments } from '../shared/markdown-sections.ts'

/** The sections of docs/releases/TEMPLATE.md. All must say something, if only "None". */
export const RELEASE_SECTIONS = ['Summary', 'Breaking changes', 'New', 'Fixed', 'Security', 'How to verify'] as const

/** The folders and files the app is built from: a change to one of them reaches visitors. */
const APP_PATHS = /^(?:(?:src|edge|public)\/.|(?:index\.html|vite\.config\.ts|wrangler\.jsonc)$)/

/** Files within the app's folders that never reach visitors: tests, fixtures and the test setup. */
const TEST_PATHS = /^src\/test\/|^(?:src|edge)\/(?:.*\/)?fixtures\/|\.test\.tsx?$/

/** Titles that promise not to change the app's behaviour: formatting, tests, and comments or documentation. */
const TITLE_WITHOUT_RELEASE = /^(?:style|test|docs)(?:\([^()]*\))?: /

/** The login of the account that opens Dependabot's pull requests. */
const DEPENDABOT = 'dependabot[bot]'

/** Semantic versioning, with an optional pre-release such as `-beta.1`. */
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9a-z]+(\.[0-9a-z]+)*)?$/

/** What a pull request changes, as far as the release rule needs it. */
export interface PullRequest {
  /** The title, a Conventional Commits header. Untrusted text. */
  readonly title: string
  /** The login of the author on GitHub; empty for a check on the developer's computer. */
  readonly author: string
  /** Paths of all added, changed and deleted files, from the root of the repository. */
  readonly changedFiles: readonly string[]
  /** Whether `dependencies` in `package.json` differ. `devDependencies` don't count: they are not part of the app. */
  readonly dependenciesChanged: boolean
  /** The version on `main`. */
  readonly baseVersion: string
  /** The version in the pull request. */
  readonly version: string
}

/** The texts that make up a release. */
export interface Release {
  /** The version in `package.json`. */
  readonly version: string
  /** The text of its release notes, or `undefined` if the file is missing. */
  readonly notes: string | undefined
  /** The text of docs/releases/TEMPLATE.md. */
  readonly template: string
}

/** Whether the text is a version this project can release, such as `1.2.3` or `1.2.3-beta.1`. */
export function isVersion(version: string): boolean {
  return VERSION.test(version)
}

/** The files that reach visitors, which is why a release is due. */
export function findAppFiles(changedFiles: readonly string[]): string[] {
  return changedFiles.filter((file) => APP_PATHS.test(file) && !TEST_PATHS.test(file))
}

/** Whether `version` comes after `base` in semantic versioning; a pre-release comes before its final version. */
export function isNewerVersion(version: string, base: string): boolean {
  const [core = '', ...suffix] = version.split('-')
  const [baseCore = '', ...baseSuffix] = base.split('-')
  const byNumber = core.localeCompare(baseCore, 'en', { numeric: true })
  if (byNumber !== 0) return byNumber > 0
  if (suffix.length === 0 || baseSuffix.length === 0) return suffix.length < baseSuffix.length
  return suffix.join('-').localeCompare(baseSuffix.join('-'), 'en', { numeric: true }) > 0
}

/**
 * Problems with the version of a pull request, in words for its author: a release is due and the version is the same,
 * or the version changed without a reason. Empty when all is well.
 *
 * Dependabot's pull requests may leave the version alone: the next release names the update.
 */
export function checkVersionChange({ title, author, changedFiles, dependenciesChanged, baseVersion, version }: PullRequest): string[] {
  if (!isVersion(version)) return [`"${version}" in package.json is not a version such as 1.2.3.`]
  const reasons = findAppFiles(changedFiles)
  if (dependenciesChanged) reasons.push('dependencies in package.json')
  const due = reasons.length > 0 && !TITLE_WITHOUT_RELEASE.test(title)

  if (version === baseVersion) {
    if (!due || author === DEPENDABOT) return []
    return [`This changes the app (${reasons.slice(0, 3).join(', ')}), so it needs a new version. ${baseVersion} is the version on main.`]
  }
  if (!isNewerVersion(version, baseVersion)) return [`The version ${version} is lower than ${baseVersion}, the version on main.`]
  if (!due) return [`This does not change the app, so the version must stay ${baseVersion}. It is ${version}.`]
  return []
}

/** Problems with the release notes of a version, in words for the person who prepares it. Empty when they are complete. */
export function checkNotes({ version, notes, template }: Release): string[] {
  const file = `docs/releases/v${version}.md`
  if (notes === undefined) return [`${file} is missing. Copy docs/releases/TEMPLATE.md.`]
  const problems: string[] = []
  const title = withoutComments(notes).trimStart().split(/\r?\n/, 1)[0] ?? ''
  if (title !== `# v${version}` && !title.startsWith(`# v${version}: `))
    problems.push(`${file} must start with "# v${version}" or "# v${version}: a short title".`)
  else if (/<[^>]*>/.test(title)) problems.push(`${file} still has the placeholder in its title. Write one, or end after the version.`)
  problems.push(...unfilledSections(notes, template, RELEASE_SECTIONS).map((problem) => `${file}: ${problem}`))
  return problems
}

/** Problems that stop the release of a tag: it does not match the version, or the notes are incomplete. */
export function checkTag(tag: string, release: Release): string[] {
  if (!isVersion(release.version)) return [`"${release.version}" in package.json is not a version such as 1.2.3.`]
  if (tag !== `v${release.version}`) return [`The tag "${tag}" does not match package.json, which has version ${release.version}.`]
  return checkNotes(release)
}
