import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { findAnchors, findBrokenLinks, findLinkTargets, type Repository } from './markdown-links.ts'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))

/** A repository in memory: paths and their text. */
function repositoryOf(texts: Readonly<Record<string, string>>): Repository {
  return { files: new Set(Object.keys(texts)), read: (path) => texts[path] ?? '' }
}

describe("the repository's own documents", () => {
  // Also new files that are not committed yet, but nothing that git ignores.
  const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' })
  const files = new Set(listed.split('\0').filter((path) => path !== '' && existsSync(ROOT + path)))
  const documents = [...files].filter((path) => path.endsWith('.md'))

  it('are found', () => {
    expect(documents).toContain('README.md')
    expect(documents.length).toBeGreaterThan(50)
  })

  it('have no broken link (spec 0002, R10)', () => {
    const repository: Repository = { files, read: (path) => readFileSync(ROOT + path, 'utf8') }
    expect(documents.flatMap((path) => findBrokenLinks(path, repository))).toEqual([])
  })
})

describe('findBrokenLinks', () => {
  const texts = { 'README.md': '# App\n\n## The edge', 'docs/edge.md': '# Edge\n\n## Ways in\n', 'docs/adr/0001-a.md': '# A', 'docs/a b.md': '# Spaces' }

  it.each([
    'edge.md',
    './edge.md',
    '../README.md',
    '../README.md#the-edge',
    '/README.md',
    'adr/',
    'adr',
    '../',
    'a%20b.md',
    '#here',
    'https://example.com/missing.md',
    'mailto:someone@example.com',
    '//example.com/missing.md',
  ])('accepts "%s"', (link) => {
    expect(findBrokenLinks('docs/links.md', repositoryOf({ ...texts, 'docs/links.md': `# Here\n[text](${link})` }))).toEqual([])
  })

  it.each([
    'missing.md',
    'README.md',
    'Edge.md',
    'decisions/',
    'adr/0001',
    '../../README.md',
    '../README.md#missing',
    '#missing',
    '/docs/missing.md',
    '%E0%A4%A.md',
  ])('refuses "%s"', (link) => {
    expect(findBrokenLinks('docs/links.md', repositoryOf({ ...texts, 'docs/links.md': `# Here\n[text](${link})` }))).toEqual([`docs/links.md: ${link}`])
  })
})

describe('findLinkTargets', () => {
  it('finds inline links, images, references and HTML', () => {
    const markdown = '[a](a.md) and [![b](b.png)](b.md "title")\n\n[c][d]\n\n[d]: d.md\n<a href="e.md"><img alt="" src="f.png"></a>'
    expect(findLinkTargets(markdown).toSorted()).toEqual(['a.md', 'b.md', 'b.png', 'd.md', 'e.md', 'f.png'])
  })

  it('ignores everything after a comment that never closes, as GitHub does', () => {
    expect(findLinkTargets('[a](a.md)\n<!-- one --> [b](b.md)\n<!-- [c](c.md)')).toEqual(['a.md', 'b.md'])
  })

  it('ignores code and comments', () => {
    expect(findLinkTargets('`[a](a.md)`\n\n```md\n[b](b.md)\n```\n\n<!-- [c](c.md) -->\n\n``a ` [d](d.md)``')).toEqual([])
  })
})

describe('findAnchors', () => {
  it('names headings as GitHub does', () => {
    const markdown = '# The edge: `/api/*` & more\n## Größe\n## Same\n## Same\n### A [link](b.md)\n```sh\n# no heading\n```'
    expect([...findAnchors(markdown)]).toEqual(['the-edge-api--more', 'größe', 'same', 'same-1', 'a-link'])
  })
})
