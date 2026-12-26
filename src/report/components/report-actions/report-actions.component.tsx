import { Button } from 'minerva-ui-lib/components/button'
import { Text } from 'minerva-ui-lib/components/text'
import { toast } from 'minerva-ui-lib/components/toast'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { ReadAgainOutcome } from '@/fingerprint/types/fingerprint.types'
import { useReport } from '@/report/hooks/use-report.hook'

/** One id for every toast of these buttons, so a new message replaces the last instead of stacking. */
const REPORT_TOAST_ID = 'report'

/** The toast text for each outcome of "Read again"; `null` shows nothing. */
const READ_AGAIN_TOASTS = {
  same: 'report.toastSame',
  first: 'report.toastSame',
  changed: 'report.toastChanged',
  noId: 'report.toastNoId',
  busy: null,
} as const satisfies Record<ReadAgainOutcome, string | null>

/**
 * The footer's "Download report", with a sentence on what the file holds, "Copy my report" and "Read again", with a
 * toast confirming what happened (copied, clipboard refused, ID unchanged or changed). The browser itself shows a
 * download. All wait while the browser is being read.
 */
export function ReportActions() {
  const { t } = useTranslation()
  const report = useReport()
  const noteId = useId()

  const copy = async () => {
    const copied = await report.copyReport()
    toast.add({
      id: REPORT_TOAST_ID,
      title: t(copied ? 'report.toastCopied' : 'report.toastCopyFailed'),
    })
  }
  const readAgain = async () => {
    const key = READ_AGAIN_TOASTS[await report.readAgain()]
    if (key) toast.add({ id: REPORT_TOAST_ID, title: t(key) })
  }

  return (
    <div className="flex flex-col items-start gap-4">
      <Button onClick={report.downloadReport} disabled={report.busy} aria-describedby={noteId}>
        {t('report.download')}
      </Button>
      <Text size="label" id={noteId} className="max-w-prose">
        {t('report.downloadNote')}
      </Text>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={copy} disabled={report.busy}>
          {t('report.copy')}
        </Button>
        <Button variant="secondary" onClick={readAgain} disabled={report.busy}>
          {t('report.again')}
        </Button>
      </div>
    </div>
  )
}
