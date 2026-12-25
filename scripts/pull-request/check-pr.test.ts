import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { checkBody, checkTitle, REQUIRED_SECTIONS } from './check-pr.ts'

const template = readFileSync(new URL('../../.github/pull_request_template.md', import.meta.url), 'utf8')
const filled = REQUIRED_SECTIONS.map((name) => `## ${name}\n\nNone\n`).join('\n')

describe('checkTitle', () => {
  it.each([
    'feat(dialog): add confirm and undo',
    'docs: write the README',
    'refactor(nav)!: rename two parts',
    'feat(ui): design review: alert variants',
    'build(deps): bump vite from 8.4.4 to 8.4.5',
  ])('accepts "%s"', (title) => {
    expect(checkTitle(title)).toEqual([])
  })

  it.each([
    ['no type', 'Add a dialog'],
    ['an empty title', ''],
    ['an unknown type', 'feature(dialog): add undo'],
    ['a capital type', 'Feat: add undo'],
    ['no space after the colon', 'feat:add undo'],
    ['no description', 'feat(dialog): '],
    ['two spaces', 'feat:  add undo'],
    ['an empty scope', 'feat(): add undo'],
    ['a full stop', 'feat: add undo.'],
    ['a second line', 'feat: add undo\nrm -rf'],
  ])('refuses %s', (_name, title) => {
    expect(checkTitle(title)).not.toEqual([])
  })
})

describe('checkBody', () => {
  it('accepts a description with every section, "None" included', () => {
    expect(checkBody(filled, template)).toEqual([])
  })

  it('accepts the line endings of the web editor', () => {
    expect(checkBody(filled.replaceAll('\n', '\r\n'), template)).toEqual([])
  })

  it('refuses the untouched template, section by section', () => {
    expect(checkBody(template, template)).toHaveLength(REQUIRED_SECTIONS.length)
  })

  it('refuses an empty description', () => {
    expect(checkBody('', template)).toHaveLength(REQUIRED_SECTIONS.length)
  })

  it('names the section that is missing', () => {
    expect(checkBody(filled.replace('## Proof', '## Evidence'), template)).toEqual(['The section "## Proof" is missing.'])
  })

  it('does not count text inside a comment', () => {
    expect(checkBody(filled.replace('## Risk\n\nNone', '## Risk\n\n<!-- None -->'), template)).toEqual([
      'The section "## Risk" is not filled in. Write "None" if nothing applies.',
    ])
  })

  it('keeps a heading in pasted output inside its section', () => {
    expect(checkBody(filled.replace('## Proof\n\nNone', '## Proof\n\n```\n## Output\nok\n```'), template)).toEqual([])
  })
})

describe('the command that CI runs', () => {
  /** Runs the check the way the workflow does, with untrusted text in environment variables only. */
  function runCheck(variables: Readonly<Record<string, string>>) {
    const script = fileURLToPath(new URL('check-pr.ts', import.meta.url))
    return spawnSync(process.execPath, [script], { encoding: 'utf8', env: { PATH: process.env.PATH, ...variables } })
  }

  it('passes a good title and description', () => {
    expect(runCheck({ PR_TITLE: 'feat(home): add a menu', PR_BODY: filled })).toMatchObject({ status: 0 })
  })

  it('names the problems of both, and fails', () => {
    const result = runCheck({ PR_TITLE: 'Add a menu', PR_BODY: filled.replace('## Risk', '## Risks') })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('The title "Add a menu" does not follow')
    expect(result.stderr).toContain('The section "## Risk" is missing.')
  })

  it('fails without a title and description', () => {
    expect(runCheck({})).toMatchObject({ status: 1 })
  })

  it("checks only the title of Dependabot's pull requests", () => {
    const update = { PR_AUTHOR: 'dependabot[bot]', PR_BODY: 'Bumps vite.' }
    expect(runCheck({ ...update, PR_TITLE: 'build(deps-dev): bump vite from 8.4.1 to 8.4.2' })).toMatchObject({ status: 0 })
    expect(runCheck({ ...update, PR_TITLE: 'Bump vite' })).toMatchObject({ status: 1 })
  })
})
