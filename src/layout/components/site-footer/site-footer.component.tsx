import { useTranslation } from "react-i18next";
import { useBuildInfo } from "@/layout/hooks/use-build-info.hook";
import { ReportActions } from "@/report/components/report-actions/report-actions.component";
import "@/layout/components/site-footer/site-footer.component.css";

/**
 * The page footer: "Copy my report" and "Read again", what happens to the visitor's data, which outside requests the page makes (its own
 * server and Cloudflare's STUN server), and where the research comes from. Centred at the bottom: which build is served (date,
 * commit and version), so anyone can check what is actually deployed; the commit links to its page on
 * GitHub when it is known.
 */
export function SiteFooter() {
  const { t } = useTranslation();
  const build = useBuildInfo();

  return (
    <footer className="fpm-site-footer">
      <div className="fpm-site-footer__inner">
        <ReportActions />
        <p className="fpm-site-footer__note">{t("footer.note")}</p>
        <p className="fpm-site-footer__note">{t("footer.requests")}</p>
        <p className="fpm-site-footer__note">{t("footer.cssProbe")}</p>
      </div>
      <p className="fpm-site-footer__build">
        {t("footer.builtAt", { date: build.builtAt })} (
        {build.commitUrl ? (
          <a
            className="fpm-site-footer__commit"
            href={build.commitUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {build.commit}
          </a>
        ) : (
          build.commit
        )}
        ) · {t("footer.version", { version: build.version })}
      </p>
    </footer>
  );
}
