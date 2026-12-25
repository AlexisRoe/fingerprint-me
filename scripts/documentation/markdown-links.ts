/**
 * Finds links between the repository's own documents that lead nowhere. Addresses on the web are not checked: that needs
 * the network, and would make the tests depend on other sites. `markdown-links.test.ts` runs it over the repository.
 */
import { posix } from 'node:path'
import { withoutComments } from '../shared/markdown-sections.ts'

/** What the check needs to know about the repository. */
export interface Repository {
  /** Paths of all files from the root, with `/`. Compared exactly, because GitHub tells upper and lower case apart. */
  readonly files: ReadonlySet<string>
  /** Reads a file of `files`. */
  readonly read: (path: string) => string
}

/** The text without code, where brackets are no links. Line breaks stay. */
function withoutCode(text: string): string {
  return text.replace(/^( *)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ *\2[^\n]*$/gm, '').replace(/(`+)(?!`)[\s\S]*?[^`]\1(?!`)/g, '')
}

/** The targets of all links and images: inline, by reference, and in HTML. */
export function findLinkTargets(markdown: string): string[] {
  const text = withoutComments(withoutCode(markdown))
  const patterns = [
    /\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^)]*)?\)/g,
    /^ {0,3}\[[^\]]+\]:\s*<?([^\s>]+)/gm,
    /<(?:a|img|source)\s[^>]*?(?:href|src|srcset)="([^"\s]+)/g,
  ]
  return patterns.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => match[1] ?? ''))
}

/** The anchors GitHub makes from the headings of a document; a repeated heading gets a number. */
export function findAnchors(markdown: string): Set<string> {
  const text = markdown.replace(/^( *)(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ *\2[^\n]*$/gm, '')
  const anchors = new Set<string>()
  for (const [, heading = ''] of text.matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
    const slug = heading
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
      .replace(/\s/g, '-')
    let anchor = slug
    for (let count = 1; anchors.has(anchor); count += 1) anchor = `${slug}-${count}`
    anchors.add(anchor)
  }
  return anchors
}

/**
 * The broken links of one document, as `docs/a.md: ../b.md`. A link is broken when its file, folder or heading does not
 * exist, or when it leaves the repository.
 *
 * @example
 * findBrokenLinks('docs/a.md', { files: new Set(['docs/a.md']), read: () => '[b](b.md)' }) // ['docs/a.md: b.md']
 */
export function findBrokenLinks(path: string, { files, read }: Repository): string[] {
  const exists = (target: string): boolean => target === '.' || files.has(target) || [...files].some((file) => file.startsWith(`${target}/`))
  const isBroken = (link: string): boolean => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(link)) return false
    const [file = '', anchor] = link.split('#', 2)
    let decoded: string
    try {
      decoded = decodeURIComponent(file)
    } catch {
      return true
    }
    const base = decoded.startsWith('/') ? '.' : posix.dirname(path)
    const target = decoded === '' ? path : posix.join(base, decoded).replace(/(?<=.)\/$/, '')
    if (!exists(target)) return true
    return anchor !== undefined && target.endsWith('.md') && !findAnchors(read(target)).has(anchor)
  }
  return findLinkTargets(read(path))
    .filter(isBroken)
    .map((link) => `${path}: ${link}`)
}
