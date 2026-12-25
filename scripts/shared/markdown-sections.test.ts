import { describe, expect, it } from 'vitest'
import { unfilledSections, withoutComments } from './markdown-sections.ts'

const TEMPLATE = '# Title\n\n## New\n\n<!-- What is new? -->\n\n- Version:\n\n## Fixed\n'

describe('withoutComments', () => {
  it.each([
    ['a <!-- b --> c', 'a  c'],
    ['a <!-- b\nc --> d', 'a  d'],
    ['a <!-- never closed', 'a '],
    ['<!-- a --> b <!-- c -->', ' b '],
    ['', ''],
  ])('turns %j into %j', (text, expected) => {
    expect(withoutComments(text)).toBe(expected)
  })
})

describe('unfilledSections', () => {
  it('accepts sections with text, also with Windows line endings', () => {
    expect(unfilledSections('## New\r\n\r\nA menu\r\n\r\n## Fixed\r\nNone\r\n', TEMPLATE, ['New', 'Fixed'])).toEqual([])
  })

  it.each([
    ['nothing', ''],
    ['only spaces', '   \n'],
    ['only a comment', '<!-- A menu -->\n'],
    ["only the template's own line", '- Version:\n'],
  ])('refuses a section with %s', (_case, content) => {
    expect(unfilledSections(`## New\n${content}\n## Fixed\nNone\n`, TEMPLATE, ['New', 'Fixed'])).toEqual([expect.stringContaining('"## New" is not filled in')])
  })

  it('names a missing section, also when the heading only stands in a comment', () => {
    expect(unfilledSections('<!--\n## New\n-->\n## Fixed\nNone', TEMPLATE, ['New'])).toEqual(['The section "## New" is missing.'])
  })

  it("keeps headings of the author's own inside the section", () => {
    expect(unfilledSections('## New\n## My heading\nText', TEMPLATE, ['New'])).toEqual([])
  })
})
