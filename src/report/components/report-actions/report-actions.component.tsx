import { useTranslation } from "react-i18next";
import type { ReadAgainOutcome } from "@/fingerprint/types/fingerprint.types";
import { Toast } from "@/layout/components/toast/toast.component";
import { useReport } from "@/report/hooks/use-report.hook";
import { useToast } from "@/shared/hooks/use-toast.hook";
import "@/report/components/report-actions/report-actions.component.css";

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
  const toast = useToast();

  const copy = async () => {
    const copied = await report.copyReport();
    toast.show(t(copied ? "report.toastCopied" : "report.toastCopyFailed"));
  };
  const readAgain = async () => {
    const key = READ_AGAIN_TOASTS[await report.readAgain()];
    if (key) toast.show(t(key));
  };

  return (
    <div className="fpm-report-actions">
      <button
        type="button"
        className="fpm-report-actions__button fpm-report-actions__button--primary"
        onClick={copy}
        disabled={report.busy}
      >
        {t("report.copy")}
      </button>
      <button
        type="button"
        className="fpm-report-actions__button"
        onClick={readAgain}
        disabled={report.busy}
      >
        {t("report.again")}
      </button>
      <Toast message={toast.message} />
    </div>
  );
}
