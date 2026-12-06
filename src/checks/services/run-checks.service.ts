import type { CheckDefinition, CheckInput, CheckResult } from "@/checks/types/check.types";

/**
 * Runs every check over one reading, in definition order. A check that throws despite its contract
 * counts as `unknown`, so one faulty check never hides the others.
 *
 * @example
 * runChecks(CHECK_DEFINITIONS, { results, serverInfo, now: new Date() });
 */
export function runChecks(
  definitions: readonly CheckDefinition[],
  input: CheckInput,
): CheckResult[] {
  return definitions.map(({ id, run }) => {
    try {
      return { id, ...run(input) };
    } catch {
      return { id, outcome: "unknown", message: "notEnoughData" };
    }
  });
}
