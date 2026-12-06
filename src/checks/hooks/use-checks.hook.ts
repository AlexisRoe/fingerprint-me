import { useMemo } from "react";
import { CHECK_DEFINITIONS } from "@/checks/constants/check-registry.constants";
import { runChecks } from "@/checks/services/run-checks.service";
import type { CheckResult } from "@/checks/types/check.types";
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
}

/**
 * The consistency checks over the page's reading of the browser and what the server saw of it,
 * recomputed whenever the browser is read (again) and when the opt-in GPU test finishes. Pure
 * comparisons in the browser: nothing is sent.
 *
 * @example
 * const { ready, checks, consistent } = useChecks();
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
    };
  }, [ready, results, serverInfo, gpuTiming]);
}
