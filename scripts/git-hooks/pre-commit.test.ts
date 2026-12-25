import { type SpawnSyncReturns, spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/** The repository whose hook and Biome settings are tested. */
const ROOT = fileURLToPath(new URL('../..', import.meta.url))

/** Stands in for gitleaks, which CI does not install here: refuses a commit whose staged content has the word LEAK. */
const FAKE_GITLEAKS = '#!/bin/sh\nif git diff --cached | grep -q LEAK; then echo "leak found" >&2; exit 1; fi\n'

const BADLY_FORMATTED = 'export const greeting = "hello";\n'
const FORMATTED = "export const greeting = 'hello'\n"

/** The temporary repository of the running test. */
let repository: string

/** Runs git in the temporary repository, without the settings of the computer or of a surrounding git hook. */
function git(...args: string[]): SpawnSyncReturns<string> {
  const inherited = Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_'))
  return spawnSync('git', args, {
    cwd: repository,
    encoding: 'utf8',
    env: {
      ...Object.fromEntries(inherited),
      PATH: `${join(repository, 'bin')}${delimiter}${process.env.PATH}`,
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    },
  })
}

function write(name: string, content: string): void {
  writeFileSync(join(repository, name), content)
}

function read(name: string): string {
  return readFileSync(join(repository, name), 'utf8')
}

/** The content of a file in the last commit. */
function committed(name: string): string {
  return git('show', `HEAD:${name}`).stdout
}

function writeExecutable(name: string, content: string): void {
  write(name, content)
  chmodSync(join(repository, name), 0o755)
}

describe('the pre-commit hook', () => {
  beforeEach(() => {
    repository = mkdtempSync(join(tmpdir(), 'pre-commit-'))
    for (const folder of ['bin', 'hooks', '.husky']) mkdirSync(join(repository, folder))
    copyFileSync(join(ROOT, 'biome.json'), join(repository, 'biome.json'))
    copyFileSync(join(ROOT, '.husky/pre-commit'), join(repository, '.husky/pre-commit'))
    symlinkSync(join(ROOT, 'node_modules'), join(repository, 'node_modules'))
    writeExecutable('bin/gitleaks', FAKE_GITLEAKS)
    // Husky runs the hook the same way: `sh -e`, from the root of the repository.
    writeExecutable('hooks/pre-commit', '#!/bin/sh\nexec sh -e .husky/pre-commit\n')
    write('.gitignore', '/bin\n/hooks\n/.husky\n/node_modules\n')
    git('init', '--quiet')
    write('old.ts', FORMATTED)
    git('add', '.gitignore', 'biome.json', 'old.ts')
    git('commit', '--quiet', '-m', 'first')
    git('config', 'core.hooksPath', 'hooks')
  })

  afterEach(() => {
    rmSync(repository, { recursive: true, force: true })
  })

  it('commits a badly formatted file in the right format', () => {
    write('greeting.ts', BADLY_FORMATTED)
    git('add', 'greeting.ts')

    expect(git('commit', '-m', 'second')).toMatchObject({ status: 0 })
    expect(committed('greeting.ts')).toBe(FORMATTED)
    expect(git('status', '--porcelain').stdout).toBe('')
  })

  it('commits a file that is staged in part as a whole', () => {
    write('greeting.ts', BADLY_FORMATTED)
    git('add', 'greeting.ts')
    write('greeting.ts', `${BADLY_FORMATTED}export const later = "added";\n`)

    expect(git('commit', '-m', 'second')).toMatchObject({ status: 0 })
    expect(committed('greeting.ts')).toBe(`${FORMATTED}export const later = 'added'\n`)
  })

  it('scans for secrets after formatting, so a secret that was not staged yet cannot slip in', () => {
    write('greeting.ts', BADLY_FORMATTED)
    git('add', 'greeting.ts')
    write('greeting.ts', `${BADLY_FORMATTED}export const token = "LEAK";\n`)

    const commit = git('commit', '-m', 'second')

    expect(commit.status).not.toBe(0)
    expect(commit.stderr).toContain('leak found')
    expect(git('rev-list', '--count', 'HEAD').stdout.trim()).toBe('1')
  })

  it('leaves files alone that are not part of the commit', () => {
    write('greeting.ts', BADLY_FORMATTED)
    write('other.ts', BADLY_FORMATTED)
    git('add', 'greeting.ts')

    expect(git('commit', '-m', 'second')).toMatchObject({ status: 0 })
    expect(read('other.ts')).toBe(BADLY_FORMATTED)
    expect(git('status', '--porcelain').stdout).toBe('?? other.ts\n')
  })

  it('refuses a commit with a lint error that Biome cannot fix', () => {
    write('greeting.ts', 'export const greeting: any = 1\n')
    git('add', 'greeting.ts')

    const commit = git('commit', '-m', 'second')

    expect(commit.status).not.toBe(0)
    expect(commit.stderr + commit.stdout).toContain('noExplicitAny')
  })

  it.each([
    ['a file Biome does not format', () => write('notes.md', '# Notes\n')],
    ['a file with spaces and quotes in its name', () => write(`it's a "test".ts`, BADLY_FORMATTED)],
    ['a deleted file', () => rmSync(join(repository, 'old.ts'))],
  ])('commits %s', (_case, change) => {
    change()
    git('add', '--all')

    expect(git('commit', '-m', 'second')).toMatchObject({ status: 0 })
    expect(git('rev-list', '--count', 'HEAD').stdout.trim()).toBe('2')
  })
})
