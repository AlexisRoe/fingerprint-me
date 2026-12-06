import { useMemo } from "react";
import { CHECK_DEFINITIONS } from "@/checks/constants/check-registry.constants";
import { runChecks } from "@/checks/services/run-checks.service";
import type { CheckId, CheckResult } from "@/checks/types/check.types";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { useFingerprintStore } from "@/fingerprint/store/fingerprint-store.context";

/** What {@link useChecks} returns. */
export interface UseChecksReturn {
  /** Whether the checks are ready (`false` while the browser is being read). */
  ready: boolean;
  /** Every check's finding, in page order; empty until ready. */
  checks: readonly CheckResult[];
  /** How many checks came out consistent. */
  consistent: number;
  /**
   * Every check still waiting for the reading, in page order; empty once ready. Lets the page show
   * each check's place before its result, so the page does not grow under a visitor who scrolls on.
   */
  pending: readonly CheckId[];
}

/** Every check's id, in page order. */
const ALL_CHECK_IDS: readonly CheckId[] = CHECK_DEFINITIONS.map((definition) => definition.id);

/**
 * The consistency checks over the page's reading of the browser and what the server saw of it,
 * recomputed whenever the browser is read (again) and when the opt-in GPU test finishes. Pure
 * comparisons in the browser: nothing is sent.
 *
 * @example
 * const { ready, checks, consistent, pending } = useChecks();
 */
export function useChecks(): UseChecksReturn {
  const { status, results, serverInfo } = useFingerprint();
  const ready = status === "done";
  const gpuTiming = useFingerprintStore((state) =>
    state.gpuTiming.phase === "done" ? state.gpuTiming.result : null,
  );

  return useMemo(() => {
    const checks = ready
      ? runChecks(CHECK_DEFINITIONS, { results, serverInfo, now: new Date(), gpuTiming })
      : [];
    return {
      ready,
      checks,
      consistent: checks.filter((check) => check.outcome === "consistent").length,
      pending: ready ? [] : ALL_CHECK_IDS,
    };
  }, [ready, results, serverInfo, gpuTiming]);
}
