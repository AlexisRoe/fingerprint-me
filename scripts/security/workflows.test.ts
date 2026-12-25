import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const FOLDER = new URL('../../.github/workflows/', import.meta.url)

function readWorkflow(name: string): string {
  return readFileSync(new URL(name, FOLDER), 'utf8')
}

/** The jobs of a workflow by id, each with its text. Relies on the indentation this repository uses. */
function readJobs(workflow: string): Map<string, string> {
  const [, ...parts] = workflow.slice(workflow.indexOf('\njobs:\n')).split(/^ {2}(?=[a-z][a-z-]*:$)/m)
  return new Map(parts.map((part) => [part.slice(0, part.indexOf(':')), part]))
}

describe.each(readdirSync(FOLDER))('the workflow %s', (name) => {
  const workflow = readWorkflow(name)

  it('starts without permissions, and every job names its own', () => {
    expect(workflow).toMatch(/^permissions: \{\}$/m)
    const jobs = readJobs(workflow)
    expect(jobs.size).toBeGreaterThan(0)
    for (const [id, job] of jobs) expect(job, id).toMatch(/^ {4}permissions:/m)
  })

  it('never runs with the rights of the repository on code from a pull request', () => {
    expect(workflow).not.toMatch(/^\s*(?:pull_request_target|workflow_run):/m)
  })
})

describe('the check "Security"', () => {
  const jobs = readJobs(readWorkflow('security.yml'))
  const gate = jobs.get('security') ?? ''
  const script = gate.slice(gate.indexOf('run: |\n') + 'run: |\n'.length)
  const passed = { CODE: 'success', DEPENDENCY_REVIEW: 'success', AUDIT: 'success', SECRETS: 'success', WORKFLOWS: 'success' }

  /** Runs the script of the job with the given results, as GitHub would (`bash -e`). */
  function runGate(event: string, results: Readonly<Record<string, string>>) {
    return spawnSync('bash', ['-e', '-c', script], { encoding: 'utf8', env: { PATH: process.env.PATH, EVENT: event, ...passed, ...results } }).status
  }

  it('waits for every other job of the workflow, and always runs', () => {
    const needs = /^ {4}needs: \[(.+)\]$/m.exec(gate)?.[1]?.split(', ') ?? []
    expect(needs.toSorted()).toEqual([...jobs.keys()].filter((id) => id !== 'security').toSorted())
    for (const id of needs) expect(gate).toContain(`\${{ needs.${id}.result }}`)
    expect(gate).toMatch(/^ {4}if: always\(\)$/m)
  })

  it('passes when all jobs passed, and with the one job that does not run for the event', () => {
    expect(runGate('pull_request', { SECRETS: 'skipped' })).toBe(0)
    expect(runGate('push', { DEPENDENCY_REVIEW: 'skipped' })).toBe(0)
    expect(runGate('schedule', { DEPENDENCY_REVIEW: 'skipped' })).toBe(0)
  })

  it.each(Object.keys(passed))('fails when %s failed, was cancelled or has no result', (job) => {
    for (const event of ['pull_request', 'push']) {
      for (const result of ['failure', 'cancelled', '']) expect(runGate(event, { [job]: result }), `${event}: ${result}`).toBe(1)
    }
  })

  it('fails when a job was skipped that should have run', () => {
    expect(runGate('pull_request', { DEPENDENCY_REVIEW: 'skipped' })).toBe(1)
    expect(runGate('push', { SECRETS: 'skipped' })).toBe(1)
    expect(runGate('push', { AUDIT: 'skipped' })).toBe(1)
  })
})
