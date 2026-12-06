import { useCallback } from "react";
import { useBehaviourReport } from "@/behaviour/hooks/use-behaviour-report.hook";
import { useChecks } from "@/checks/hooks/use-checks.hook";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { useFingerprintStore } from "@/fingerprint/store/fingerprint-store.context";
import type { ReadAgainOutcome } from "@/fingerprint/types/fingerprint.types";
import { buildReport, formatReport } from "@/report/services/report.service";

/** The clipboard the report is written to; tests pass a fake. */
export interface ReportClipboard {
  /** Writes text; rejects when the browser refuses. */
  writeText: (text: string) => Promise<void>;
}

/** What {@link useReport} returns. */
export interface UseReportReturn {
  /** Whether the browser is being read; copying and reading again wait for it. */
  busy: boolean;
  /**
   * Copies the report as JSON to the clipboard. Resolves `true` when copied, `false` when the
   * browser has no clipboard or refused access. Call only from a click: browsers require it.
   */
  copyReport: () => Promise<boolean>;
  /** Reads every signal again and tells whether the ID stayed the same. */
  readAgain: () => Promise<ReadAgainOutcome>;
}

/**
 * "Copy my report" and "Read again" for the footer: the report holds the ID, every signal, every
 * check, what the server saw and, only if the visitor opted in, the behaviour demo's result. It goes
 * only to the visitor's own clipboard, never to a server.
 *
 * @param clipboard Defaults to `navigator.clipboard`.
 * @example
 * const { copyReport, readAgain, busy } = useReport();
 */
export function useReport(clipboard?: ReportClipboard): UseReportReturn {
  const fingerprint = useFingerprint();
  const { checks } = useChecks();
  const { status, definitions, results, bits, serverInfo, readAgain } = fingerprint;
  const fingerprintId = useFingerprintStore((state) => state.fingerprintId);
  const behaviour = useBehaviourReport();

  const copyReport = useCallback(async () => {
    const target = clipboard ?? globalThis.navigator?.clipboard;
    if (!target) return false;
    const report = buildReport({
      definitions,
      results,
      browserId: fingerprintId,
      identifyingBits: bits,
      checks,
      server: serverInfo,
      behaviour,
      now: new Date(),
    });
    try {
      await target.writeText(formatReport(report));
      return true;
    } catch {
      return false;
    }
  }, [clipboard, definitions, results, fingerprintId, bits, checks, serverInfo, behaviour]);

  return { busy: status !== "done", copyReport, readAgain };
}
