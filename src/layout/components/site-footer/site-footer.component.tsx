import { useTranslation } from "react-i18next";
import "@/layout/components/site-footer/site-footer.component.css";

/** The page footer: what happens to the visitor's data, and where the research comes from. */
export function SiteFooter() {
  const { t } = useTranslation();

  return (
    <footer className="fpm-site-footer">
      <div className="fpm-site-footer__inner">
        <p className="fpm-site-footer__note">{t("footer.note")}</p>
      </div>
    </footer>
  );
}
