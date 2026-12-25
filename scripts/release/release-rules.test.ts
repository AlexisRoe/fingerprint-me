import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkNotes, checkTag, checkVersionChange, isNewerVersion, type PullRequest, RELEASE_SECTIONS } from './release-rules.ts'

const template = readFileSync(new URL('../../docs/releases/TEMPLATE.md', import.meta.url), 'utf8')

function notesFor(version: string): string {
  return `# v${version}: A menu\n\n${RELEASE_SECTIONS.map((name) => `## ${name}\n\nNone\n`).join('\n')}`
}

/** A pull request that changes nothing, with the given differences. */
function pullRequest(changes: Partial<PullRequest>): PullRequest {
  return { title: 'feat: add a menu', author: 'AlexisRoe', changedFiles: [], dependenciesChanged: false, baseVersion: '1.2.2', version: '1.2.2', ...changes }
}

describe('checkVersionChange', () => {
  describe.each([
    'src/home/home.view.tsx',
    'src/fingerprint/components/fingerprint-drawing/fingerprint-drawing.component.css',
    'src/i18n/locales/de.json',
    'edge/app/main.ts',
    'public/_headers',
    'public/favicon.ico',
    'index.html',
    'vite.config.ts',
    'wrangler.jsonc',
    'src/testimonials/quote.service.ts',
  ])('a change to %s', (file) => {
    it('needs a new version', () => {
      expect(checkVersionChange(pullRequest({ changedFiles: ['README.md', file] }))).toEqual([expect.stringContaining(`(${file}), so it needs a new version`)])
      expect(checkVersionChange(pullRequest({ changedFiles: [file], version: '1.3.0' }))).toEqual([])
    })
  })

  describe.each([
    'src/home/home.view.test.tsx',
    'src/checks/checks.integration.test.ts',
    'src/test/setup-tests.ts',
    'src/signals/fixtures/readings.ts',
    'edge/request/fixtures/request.fixture.ts',
    'edge/app/router.service.test.ts',
    'docs/edge.md',
    'README.md',
    '.github/workflows/test.yml',
    'e2e/home.spec.ts',
    'scripts/dev.ts',
    'biome.json',
    'vitest.config.ts',
    'package.json',
    'package-lock.json',
    'docs/src/index.html',
    'index.html.md',
  ])('a change to %s', (file) => {
    it('must leave the version alone', () => {
      expect(checkVersionChange(pullRequest({ changedFiles: [file] }))).toEqual([])
      expect(checkVersionChange(pullRequest({ changedFiles: [file], version: '1.2.3' }))).toEqual([expect.stringContaining('must stay 1.2.2')])
    })
  })

  it('needs a new version when a package that ships with the app changes', () => {
    expect(checkVersionChange(pullRequest({ changedFiles: ['package.json'], dependenciesChanged: true }))).toEqual([
      expect.stringContaining('dependencies in package.json'),
    ])
  })

  it.each(['style: apply the format', 'test(home): cover the menu', 'docs(i18n): correct a comment'])('needs no version for the title "%s"', (title) => {
    const changedFiles = ['src/home/home.view.tsx']
    expect(checkVersionChange(pullRequest({ title, changedFiles }))).toEqual([])
    expect(checkVersionChange(pullRequest({ title, changedFiles, version: '1.2.3' }))).toHaveLength(1)
  })

  it.each(['', 'fix: style: a menu', 'styles: a menu', 'Style: a menu', 'style!: a menu', 'docs(a)(b): a menu', 'refactor: move a file', 'x\nstyle: a menu'])(
    'still needs a version for the title %j',
    (title) => {
      expect(checkVersionChange(pullRequest({ title, changedFiles: ['src/home/home.view.tsx'] }))).toHaveLength(1)
    },
  )

  it('lets Dependabot leave the version alone, and nobody whose name only looks like it', () => {
    const update = { title: 'build(deps): bump react', dependenciesChanged: true }
    expect(checkVersionChange(pullRequest({ ...update, author: 'dependabot[bot]' }))).toEqual([])
    expect(checkVersionChange(pullRequest({ ...update, author: 'dependabot' }))).toHaveLength(1)
  })

  it('refuses a version below the one on main', () => {
    expect(checkVersionChange(pullRequest({ changedFiles: ['index.html'], version: '1.2.1' }))).toEqual([expect.stringContaining('is lower than 1.2.2')])
  })

  it.each(['1.3', 'v1.3.0', '01.3.0', '1.3.0-', '../1.3.0', ''])('refuses "%s" as a version', (version) => {
    expect(checkVersionChange(pullRequest({ changedFiles: ['index.html'], version }))).toEqual([expect.stringContaining('is not a version')])
  })
})

describe('isNewerVersion', () => {
  it.each([
    ['1.2.3', '1.2.2'],
    ['1.10.0', '1.9.9'],
    ['2.0.0', '1.99.99'],
    ['1.3.0-beta.1', '1.2.2'],
    ['1.3.0', '1.3.0-beta.1'],
    ['1.3.0-beta.10', '1.3.0-beta.9'],
  ])('puts %s after %s', (newer, older) => {
    expect(isNewerVersion(newer, older)).toBe(true)
    expect(isNewerVersion(older, newer)).toBe(false)
  })

  it('does not put a version after itself', () => {
    expect(isNewerVersion('1.2.2', '1.2.2')).toBe(false)
  })
})

describe('checkNotes', () => {
  it('accepts complete notes', () => {
    expect(checkNotes({ version: '1.3.0', notes: notesFor('1.3.0'), template })).toEqual([])
  })

  it('refuses a version without notes', () => {
    expect(checkNotes({ version: '1.3.0', notes: undefined, template })).toEqual(['docs/releases/v1.3.0.md is missing. Copy docs/releases/TEMPLATE.md.'])
  })

  it.each(RELEASE_SECTIONS)('refuses notes whose section "%s" is empty', (name) => {
    const notes = notesFor('1.3.0').replace(`## ${name}\n\nNone`, `## ${name}\n`)
    expect(checkNotes({ version: '1.3.0', notes, template })).toEqual([expect.stringContaining(`"## ${name}" is not filled in`)])
  })

  it('refuses the untouched template: the title, and every section', () => {
    expect(checkNotes({ version: '1.3.0', notes: template, template })).toHaveLength(1 + RELEASE_SECTIONS.length)
  })

  it('refuses the placeholder of the template in the title', () => {
    expect(checkNotes({ version: '1.3.0', notes: notesFor('1.3.0').replace('A menu', '<short title>'), template })).toEqual([
      expect.stringContaining('placeholder'),
    ])
  })

  it('refuses notes with the title of another version', () => {
    expect(checkNotes({ version: '1.3.0', notes: notesFor('1.3.01'), template })).toHaveLength(1)
  })
})

describe('checkTag', () => {
  it.each(['1.3.0', '2.0.0-beta.1'])('accepts the tag of %s with complete notes', (version) => {
    expect(checkTag(`v${version}`, { version, notes: notesFor(version), template })).toEqual([])
  })

  it.each(['v1.3.1', '1.3.0', 'v1.3.0-beta.1', 'v1.3.0; echo', ''])('refuses the tag "%s" for version 1.3.0', (tag) => {
    expect(checkTag(tag, { version: '1.3.0', notes: notesFor('1.3.0'), template })).toEqual([expect.stringContaining('does not match')])
  })

  it('refuses a tag whose notes are missing', () => {
    expect(checkTag('v1.3.0', { version: '1.3.0', notes: undefined, template })).toHaveLength(1)
  })
})
