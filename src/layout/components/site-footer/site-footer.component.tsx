import { useTranslation } from "react-i18next";
import { Disclaimer } from "@/layout/components/disclaimer/disclaimer.component";
import { useBuildInfo } from "@/layout/hooks/use-build-info.hook";
import { ReportActions } from "@/report/components/report-actions/report-actions.component";
import "@/layout/components/site-footer/site-footer.component.css";

/**
 * The page footer, an accent band: "Copy my report" and "Read again" centred, and at the very bottom,
 * well apart from the buttons, which build is served (date, commit and version), so anyone can check
 * what is actually deployed (the commit links to its page on GitHub when it is known), with the
 * "Disclaimer" line under it.
 */
export function SiteFooter() {
  const { t } = useTranslation();
  const build = useBuildInfo();

  return (
    <footer className="fpm-site-footer">
      <div className="fpm-site-footer__inner">
        <ReportActions />
      </div>
      <div className="fpm-site-footer__bottom">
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
        <Disclaimer />
      </div>
    </footer>
  );
}
