import { type SpawnSyncReturns, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const SCRIPT = fileURLToPath(new URL('check-pinned.mjs', import.meta.url))
const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const SHA = '3d3c42e5aac5ba805825da76410c181273ba90b1'

/** The temporary project of the running test. */
let folder: string

function check(path = folder): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [SCRIPT, path], { encoding: 'utf8' })
}

function write(path: string, content: string): void {
  mkdirSync(dirname(join(folder, path)), { recursive: true })
  writeFileSync(join(folder, path), content)
}

function writeManifest(manifest: Readonly<Record<string, unknown>>): void {
  write('package.json', JSON.stringify({ packageManager: 'npm@11.21.3', ...manifest }))
}

describe('check-pinned', () => {
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'check-pinned-'))
    writeManifest({})
    write('package-lock.json', '{}')
  })

  afterEach(() => {
    rmSync(folder, { recursive: true, force: true })
  })

  it('finds nothing in this repository', () => {
    expect(check(ROOT)).toMatchObject({ status: 0, stderr: '' })
  })

  it.each(['1.2.3', '1.2.3-beta.1', 'npm:other@1.2.3'])('accepts the dependency version "%s"', (version) => {
    writeManifest({ dependencies: { react: version }, devDependencies: { vite: version } })
    expect(check()).toMatchObject({ status: 0 })
  })

  it.each(['^1.2.3', '~1.2.3', '1.2', '>=1.2.3', '*', 'latest', '', 'github:owner/repo', 'https://example.com/a.tgz', 'npm:other@^1.2.3'])(
    'refuses the dependency version "%s", also for development',
    (version) => {
      writeManifest({ dependencies: { react: version }, devDependencies: { vite: version } })
      const { status, stderr } = check()
      expect(status).toBe(1)
      expect(stderr).toContain(`dependencies > react is "${version}"`)
      expect(stderr).toContain(`devDependencies > vite is "${version}"`)
    },
  )

  it.each([`actions/checkout@${SHA} # v7.0.1`, `owner/repo/path@${SHA}`, './.github/actions/setup', '$/.github/actions/setup'])(
    'accepts the action "%s"',
    (action) => {
      write('.github/workflows/test.yml', `    steps:\n      - uses: ${action}\n`)
      expect(check()).toMatchObject({ status: 0 })
    },
  )

  it.each(['actions/checkout@v7', 'actions/checkout@main', 'actions/checkout', `actions/checkout@${SHA.slice(1)}`, '$actions/checkout@v7', 'x$/checkout@v7'])(
    'refuses the action "%s", also inside a local action',
    (action) => {
      write('.github/workflows/test.yml', `    steps:\n      - uses: ${action}\n`)
      write('.github/actions/setup/action.yml', `    - uses: "${action}"\n`)
      const { status, stderr } = check()
      expect(status).toBe(1)
      expect(stderr).toContain('.github/workflows/test.yml: line 2')
      expect(stderr).toContain('.github/actions/setup/action.yml: line 1')
    },
  )

  it('refuses a runner that changes by itself', () => {
    write('.github/workflows/test.yml', '    runs-on: ubuntu-latest\n')
    expect(check()).toMatchObject({ status: 1, stderr: expect.stringContaining('"-latest" runner') })
    write('.github/workflows/test.yml', '    runs-on: ubuntu-24.04\n')
    expect(check()).toMatchObject({ status: 0 })
  })

  it('refuses a project without a lockfile', () => {
    rmSync(join(folder, 'package-lock.json'))
    expect(check()).toMatchObject({ status: 1, stderr: expect.stringContaining('package-lock.json is missing') })
  })
})
