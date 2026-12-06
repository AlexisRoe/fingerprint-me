import type { Report, ReportInput } from "@/report/types/report.types";

/**
 * Puts the page's reading together as one report: the ID, every signal with its raw value and hash,
 * every check, and what the server saw. Pure; the visitor copies it themselves.
 *
 * @example
 * const report = buildReport({ definitions, results, browserId, identifyingBits, checks, server, now });
 */
export function buildReport(input: ReportInput): Report {
  const inId = new Set(input.definitions.filter((d) => d.partOfId).map((d) => d.id));
  return {
    generator: "fingerprint-me",
    generatedAt: input.now.toISOString(),
    browserId: input.browserId,
    identifyingBits: input.identifyingBits,
    signals: input.results.map(({ id, reading, hash }) => ({
      id,
      status: reading.status,
      partOfId: inId.has(id),
      randomised: reading.status === "ok" && reading.randomised === true,
      hash,
      value: reading.status === "ok" ? reading.value : null,
    })),
    checks: input.checks.map(({ id, outcome, message, params }) => ({
      id,
      outcome,
      message,
      params: params ?? {},
    })),
    server: input.server,
  };
}

/**
 * The report as indented JSON text, ready for the clipboard.
 *
 * @example
 * formatReport(report); // "{\n  \"generator\": \"fingerprint-me\", …"
 */
export function formatReport(report: Report): string {
  return JSON.stringify(report, null, 2);
}
