import { useTranslation } from "react-i18next";
import { ReportActions } from "@/report/components/report-actions/report-actions.component";
import "@/layout/components/site-footer/site-footer.component.css";

/**
 * The page footer: "Copy my report" and "Read again", what happens to the visitor's data, which outside requests the page makes (its own
 * server and Cloudflare's STUN server), and where the research comes from.
 */
export function SiteFooter() {
  const { t } = useTranslation();

  return (
    <footer className="fpm-site-footer">
      <div className="fpm-site-footer__inner">
        <ReportActions />
        <p className="fpm-site-footer__note">{t("footer.note")}</p>
        <p className="fpm-site-footer__note">{t("footer.requests")}</p>
        <p className="fpm-site-footer__note">{t("footer.cssProbe")}</p>
      </div>
    </footer>
  );
}
