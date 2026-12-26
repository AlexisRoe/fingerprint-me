import type { Report, ReportInput } from '@/report/types/report.types'

/**
 * Puts the page's reading together as one report: the ID, every signal with its raw value and hash,
 * every check, what the server saw, and the behaviour demo's result only when the visitor opted in.
 * Pure; the visitor copies or saves it themselves.
 *
 * @example
 * const report = buildReport({ definitions, results, browserId, identifyingBits, checks, server, behaviour, now });
 */
export function buildReport(input: ReportInput): Report {
  const inId = new Set(input.definitions.filter((d) => d.partOfId).map((d) => d.id))
  return {
    generator: 'minerva-fingerprint-me',
    generatedAt: input.now.toISOString(),
    browserId: input.browserId,
    identifyingBits: input.identifyingBits,
    signals: input.results.map(({ id, reading, hash }) => ({
      id,
      status: reading.status,
      partOfId: inId.has(id),
      randomised: reading.status === 'ok' && reading.randomised === true,
      hash,
      value: reading.status === 'ok' ? reading.value : null,
    })),
    checks: input.checks.map(({ id, outcome, message, params }) => ({
      id,
      outcome,
      message,
      params: params ?? {},
    })),
    server: input.server,
    ...(input.behaviour ? { behaviour: input.behaviour } : {}),
  }
}

/**
 * The report as indented JSON text, ready for the clipboard or a file.
 *
 * @example
 * formatReport(report); // "{\n  \"generator\": \"minerva-fingerprint-me\", …"
 */
export function formatReport(report: Report): string {
  return JSON.stringify(report, null, 2)
}

/**
 * The name of the file the report is saved as, with the day it was made (UTC, as in the report). It never holds the
 * browser ID, because file names end up in lists, backups and messages.
 *
 * @example
 * reportFileName(new Date("2026-12-26T18:00:00Z")); // "fingerprint-report-2026-12-26.json"
 */
export function reportFileName(now: Date): string {
  return `fingerprint-report-${now.toISOString().slice(0, 10)}.json`
}
