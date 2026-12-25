/**
 * Checks the release of a branch or a tag; exits with 1 and says what to do when something is wrong.
 *
 *   npm run check:release             the branch against main: is a release due, and is it complete?
 *   npm run check:release -- v1.2.3   the tag belongs to the version, and its notes are complete (release.yml)
 *
 * Environment, all optional: `BASE_REF`, the commit to compare with (default `origin/main`); `PR_TITLE` (default: the
 * branch's first commit) and `PR_AUTHOR`. The rules are in `release-rules.ts`.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { checkNotes, checkTag, checkVersionChange, isVersion, type Release } from './release-rules.ts'

/** The parts of `package.json` a release depends on. */
interface PackageJson {
  /** The version of the app. */
  readonly version: string
  /** The packages that ship with the app, and their versions. */
  readonly dependencies?: Readonly<Record<string, string>>
}

const root = process.cwd()

function git(...args: string[]): string {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

function read(path: string): string {
  return readFileSync(`${root}/${path}`, 'utf8')
}

function packageAt(commit: string): PackageJson {
  return JSON.parse(git('show', `${commit}:package.json`)) as PackageJson
}

/** The release that the files on disk describe. The path of the notes is only built from a valid version. */
function readRelease(version: string): Release {
  const path = `docs/releases/v${version}.md`
  const notes = isVersion(version) && existsSync(`${root}/${path}`) ? read(path) : undefined
  // The empty template belongs to the script, so the rule is the same wherever it runs.
  const template = readFileSync(fileURLToPath(new URL('../../docs/releases/TEMPLATE.md', import.meta.url)), 'utf8')
  return { version, notes, template }
}

function checkBranch(current: PackageJson): string[] {
  const base = git('rev-parse', '--verify', '--end-of-options', `${process.env.BASE_REF || 'origin/main'}^{commit}`).trim()
  const start = git('merge-base', base, 'HEAD').trim()
  // Without renames, a file that moves out of the app counts as deleted there. New files count before they are staged.
  const changed = git('diff', '--name-only', '--no-renames', '-z', start) + git('ls-files', '--others', '--exclude-standard', '-z')
  const problems = checkVersionChange({
    title: process.env.PR_TITLE || (git('log', '--reverse', '--format=%s', `${start}..HEAD`).split('\n')[0] ?? ''),
    author: process.env.PR_AUTHOR ?? '',
    changedFiles: changed.split('\0').filter((file) => file !== ''),
    dependenciesChanged: !isDeepStrictEqual(packageAt(start).dependencies ?? {}, current.dependencies ?? {}),
    baseVersion: packageAt(base).version,
    version: current.version,
  })
  if (problems.length > 0 || current.version === packageAt(base).version) return problems
  return checkNotes(readRelease(current.version))
}

const tag = process.argv[2]
const current = JSON.parse(read('package.json')) as PackageJson
const problems = tag === undefined ? checkBranch(current) : checkTag(tag, readRelease(current.version))
if (problems.length > 0) {
  console.error(`${problems.join('\n')}\n\nSee docs/agents/releases.md.`)
  process.exitCode = 1
} else {
  console.log(`The version ${current.version} is right.`)
}
