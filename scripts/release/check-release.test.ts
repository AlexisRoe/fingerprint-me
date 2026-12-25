import { type SpawnSyncReturns, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { RELEASE_SECTIONS } from './release-rules.ts'

const SCRIPT = fileURLToPath(new URL('check-release.ts', import.meta.url))
const NOTES = `# v1.3.0\n\n${RELEASE_SECTIONS.map((name) => `## ${name}\n\nNone\n`).join('\n')}`

/** The temporary repository of the running test: `main` at version 1.2.2, and the branch `task` checked out. */
let repository: string

/** Runs a program in the temporary repository, without the settings of the computer or of a surrounding git hook. */
function run(command: string, args: readonly string[], variables: Readonly<Record<string, string>> = {}): SpawnSyncReturns<string> {
  const inherited = Object.entries(process.env).filter(([name]) => !/^(?:GIT_|PR_|BASE_REF$)/.test(name))
  const identity = { GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com' }
  return spawnSync(command, args, {
    cwd: repository,
    encoding: 'utf8',
    env: { ...Object.fromEntries(inherited), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', ...identity, ...variables },
  })
}

function check(args: readonly string[] = [], variables: Readonly<Record<string, string>> = {}): SpawnSyncReturns<string> {
  return run(process.execPath, [SCRIPT, ...args], { BASE_REF: 'main', ...variables })
}

function write(path: string, content: string): void {
  mkdirSync(dirname(join(repository, path)), { recursive: true })
  writeFileSync(join(repository, path), content)
}

function writePackage(version: string, dependencies: Readonly<Record<string, string>> = { react: '19.3.1' }): void {
  write('package.json', JSON.stringify({ version, dependencies, devDependencies: {} }))
}

function commit(message: string): void {
  run('git', ['add', '--all'])
  run('git', ['commit', '--quiet', '-m', message])
}

describe('check-release', () => {
  beforeEach(() => {
    repository = mkdtempSync(join(tmpdir(), 'check-release-'))
    run('git', ['init', '--quiet', '--initial-branch=main'])
    writePackage('1.2.2')
    write('src/home.ts', 'export const home = 1\n')
    commit('feat: start')
    run('git', ['switch', '--quiet', '-c', 'task'])
  })

  afterEach(() => {
    rmSync(repository, { recursive: true, force: true })
  })

  it('fails when the app changed and the version did not', () => {
    write('src/home.ts', 'export const home = 2\n')
    commit('feat: change the page')

    expect(check()).toMatchObject({ status: 1, stderr: expect.stringContaining('src/home.ts') })
  })

  it('fails when the version was raised without notes, and passes with them', () => {
    write('src/home.ts', 'export const home = 2\n')
    writePackage('1.3.0')
    commit('feat: change the page')
    expect(check()).toMatchObject({ status: 1, stderr: expect.stringContaining('docs/releases/v1.3.0.md is missing') })

    write('docs/releases/v1.3.0.md', NOTES)
    expect(check()).toMatchObject({ status: 0 })
  })

  it('sees new files before they are committed', () => {
    write('src/menu.ts', 'export const menu = 1\n')

    expect(check()).toMatchObject({ status: 1, stderr: expect.stringContaining('src/menu.ts') })
  })

  it('counts a file that moves out of the app as a change to the app', () => {
    run('git', ['mv', 'src/home.ts', 'home.ts'])
    commit('refactor: move a file')

    expect(check()).toMatchObject({ status: 1, stderr: expect.stringContaining('src/home.ts') })
  })

  it('needs a version for a changed dependency, except from Dependabot', () => {
    writePackage('1.2.2', { react: '19.3.2' })
    commit('build(deps): bump react')

    expect(check()).toMatchObject({ status: 1, stderr: expect.stringContaining('dependencies in package.json') })
    expect(check([], { PR_AUTHOR: 'dependabot[bot]' })).toMatchObject({ status: 0 })
  })

  it('takes the title of the pull request, or else the first commit', () => {
    write('src/home.ts', 'export const home = 1 // the page\n')
    commit('docs: explain the page')
    write('README.md', 'Read me\n')
    commit('fix: a later commit')

    expect(check()).toMatchObject({ status: 0 })
    expect(check([], { PR_TITLE: 'feat: change the page' })).toMatchObject({ status: 1 })
  })

  it('fails when another pull request released the same version first', () => {
    write('src/home.ts', 'export const home = 2\n')
    writePackage('1.3.0')
    write('docs/releases/v1.3.0.md', NOTES)
    commit('feat: change the page')
    run('git', ['switch', '--quiet', 'main'])
    writePackage('1.3.0')
    commit('feat: be faster')
    run('git', ['switch', '--quiet', 'task'])

    expect(check()).toMatchObject({ status: 1, stderr: expect.stringContaining('1.3.0 is the version on main') })
  })

  it('checks a tag against the version and its notes', () => {
    writePackage('1.3.0')
    write('docs/releases/v1.3.0.md', NOTES)

    expect(check(['v1.3.0'])).toMatchObject({ status: 0 })
    expect(check(['v1.3.1'])).toMatchObject({ status: 1, stderr: expect.stringContaining('does not match') })
    expect(check([''])).toMatchObject({ status: 1 })
  })

  it('treats a hostile title, base and version as text', () => {
    write('src/home.ts', 'export const home = 2\n')
    writePackage('1.3.0/../../../package')
    commit('feat: change the page')

    expect(check([], { PR_TITLE: '$(touch hacked); `touch hacked`' })).toMatchObject({ status: 1, stderr: expect.stringContaining('is not a version') })
    expect(check([], { BASE_REF: '--output=hacked' }).status).not.toBe(0)
    expect(run('git', ['status', '--porcelain']).stdout).toBe('')
  })
})
