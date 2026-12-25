import { Button } from "minerva-ui-lib/components/button";
import { toast } from "minerva-ui-lib/components/toast";
import { useTranslation } from "react-i18next";
import type { ReadAgainOutcome } from "@/fingerprint/types/fingerprint.types";
import { useReport } from "@/report/hooks/use-report.hook";

/** One id for every toast of these buttons, so a new message replaces the last instead of stacking. */
const REPORT_TOAST_ID = "report";

/** The toast text for each outcome of "Read again"; `null` shows nothing. */
const READ_AGAIN_TOASTS = {
  same: "report.toastSame",
  first: "report.toastSame",
  changed: "report.toastChanged",
  noId: "report.toastNoId",
  busy: null,
} as const satisfies Record<ReadAgainOutcome, string | null>;

/**
 * The footer's "Copy my report" and "Read again" buttons, with a toast confirming what happened
 * (copied, clipboard refused, ID unchanged or changed). Both wait while the browser is being read.
 */
export function ReportActions() {
  const { t } = useTranslation();
  const report = useReport();

  const copy = async () => {
    const copied = await report.copyReport();
    toast.add({
      id: REPORT_TOAST_ID,
      title: t(copied ? "report.toastCopied" : "report.toastCopyFailed"),
    });
  };
  const readAgain = async () => {
    const key = READ_AGAIN_TOASTS[await report.readAgain()];
    if (key) toast.add({ id: REPORT_TOAST_ID, title: t(key) });
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button variant="secondary" onClick={copy} disabled={report.busy}>
        {t("report.copy")}
      </Button>
      <Button variant="secondary" onClick={readAgain} disabled={report.busy}>
        {t("report.again")}
      </Button>
    </div>
  );
}
