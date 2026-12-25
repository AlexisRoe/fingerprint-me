/**
 * Compares a filled-in Markdown template with the empty one, for release notes and pull requests: did the author write
 * something in every section? Taken over from minerva-ui-lib (`scripts/lib/markdown-sections.ts`).
 */

/** The text without HTML comments. A comment that never closes hides the rest, as on GitHub. */
export function withoutComments(text: string): string {
  return text
    .split('<!--')
    .map((part, index) => {
      if (index === 0) return part
      const end = part.indexOf('-->')
      return end === -1 ? '' : part.slice(end + 3)
    })
    .join('')
}

/** The lines of each section, by heading. Only the template's own headings start a section. */
function sections(text: string, headings: readonly string[]): Map<string, string[]> {
  const found = new Map<string, string[]>()
  let current: string[] | undefined
  for (const raw of withoutComments(text).split(/\r?\n/)) {
    const line = raw.trim()
    const heading = line.startsWith('## ') ? line.slice(3).trim() : undefined
    if (heading !== undefined && headings.includes(heading)) {
      current = found.get(heading) ?? []
      found.set(heading, current)
    } else if (line !== '') current?.push(line)
  }
  return found
}

/**
 * Problems with the named sections, in words for the author: one is missing, or says no more than the empty template.
 * Empty when all are filled in.
 *
 * @example
 * unfilledSections('## New\n', '## New\n', ['New']) // ['The section "## New" is not filled in. …']
 */
export function unfilledSections(text: string, template: string, names: readonly string[]): string[] {
  const headings = [...withoutComments(template).matchAll(/^## (.+)$/gm)].map((match) => (match[1] ?? '').trim())
  const empty = sections(template, headings)
  const written = sections(text, headings)
  const problems: string[] = []
  for (const name of names) {
    const lines = written.get(name)
    if (!lines) problems.push(`The section "## ${name}" is missing.`)
    else if (lines.every((line) => empty.get(name)?.includes(line)))
      problems.push(`The section "## ${name}" is not filled in. Write "None" if nothing applies.`)
  }
  return problems
}
