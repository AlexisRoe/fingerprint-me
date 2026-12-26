import { useCopyToClipboard } from 'minerva-ui-lib/hooks/use-copy-to-clipboard'
import { useDownload } from 'minerva-ui-lib/hooks/use-download'
import { useCallback } from 'react'
import { useBehaviourReport } from '@/behaviour/hooks/use-behaviour-report.hook'
import { useChecks } from '@/checks/hooks/use-checks.hook'
import { useFingerprint } from '@/fingerprint/hooks/use-fingerprint.hook'
import { useFingerprintStore } from '@/fingerprint/store/fingerprint-store.context'
import type { ReadAgainOutcome } from '@/fingerprint/types/fingerprint.types'
import { buildReport, formatReport, reportFileName } from '@/report/services/report.service'

/** What {@link useReport} returns. */
export interface UseReportReturn {
  /** Whether the browser is being read; copying, saving and reading again wait for it. */
  busy: boolean
  /**
   * Copies the report as JSON to the clipboard. Resolves `true` when copied, `false` when the
   * browser has no clipboard or refused access. Call only from a click: browsers require it.
   */
  copyReport: () => Promise<boolean>
  /** Saves the same JSON as a file on the visitor's device, named after the day. */
  downloadReport: () => void
  /** Reads every signal again and tells whether the ID stayed the same. */
  readAgain: () => Promise<ReadAgainOutcome>
}

/**
 * "Download report", "Copy my report" and "Read again" for the footer: the report holds the ID, every signal, every
 * check, what the server saw and, only if the visitor opted in, the behaviour demo's result. It goes
 * only to the visitor's own clipboard or device, never to a server.
 *
 * @example
 * const { copyReport, downloadReport, readAgain, busy } = useReport();
 */
export function useReport(): UseReportReturn {
  const fingerprint = useFingerprint()
  const { checks } = useChecks()
  const { status, definitions, results, bits, serverInfo, readAgain } = fingerprint
  const fingerprintId = useFingerprintStore((state) => state.fingerprintId)
  const behaviour = useBehaviourReport()
  const [, copy] = useCopyToClipboard()
  const download = useDownload()

  const writeReport = useCallback(
    (now: Date) =>
      formatReport(
        buildReport({
          definitions,
          results,
          browserId: fingerprintId,
          identifyingBits: bits,
          checks,
          server: serverInfo,
          behaviour,
          now,
        }),
      ),
    [definitions, results, fingerprintId, bits, checks, serverInfo, behaviour],
  )
  const copyReport = useCallback(async () => (await copy(writeReport(new Date()))) === 'copied', [copy, writeReport])
  const downloadReport = useCallback(() => {
    const now = new Date()
    download(writeReport(now), reportFileName(now), 'application/json')
  }, [download, writeReport])

  return { busy: status !== 'done', copyReport, downloadReport, readAgain }
}
