import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** Every session of an agent reads this file completely, so each line costs attention that the task needs. */
const MAX_LINES = 80

const ROOT = new URL('../../', import.meta.url)
const agentsFile = readFileSync(new URL('AGENTS.md', ROOT), 'utf8')

describe('AGENTS.md (spec 0002, R9)', () => {
  it(`has at most ${MAX_LINES} lines`, () => {
    expect(agentsFile.trimEnd().split('\n').length).toBeLessThanOrEqual(MAX_LINES)
  })

  it.each(readdirSync(new URL('docs/guides/', ROOT)))('leads to the guide %s', (guide) => {
    expect(agentsFile).toContain(`](docs/guides/${guide})`)
  })

  it('names only commands that exist', () => {
    const { scripts } = JSON.parse(readFileSync(new URL('package.json', ROOT), 'utf8')) as { scripts: Record<string, string> }
    const named = [...agentsFile.matchAll(/npm run ([a-z0-9:]+)/g)].map((match) => match[1] ?? '')
    expect(named.length).toBeGreaterThan(3)
    expect(named.filter((name) => !(name in scripts))).toEqual([])
  })
})
