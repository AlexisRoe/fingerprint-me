import { useTranslation } from "react-i18next";
import "@/layout/components/site-footer/site-footer.component.css";

/**
 * The page footer: what happens to the visitor's data, which outside requests the page makes (its own
 * server and Cloudflare's STUN server), and where the research comes from.
 */
export function SiteFooter() {
  const { t } = useTranslation();

  return (
    <footer className="fpm-site-footer">
      <div className="fpm-site-footer__inner">
        <p className="fpm-site-footer__note">{t("footer.note")}</p>
        <p className="fpm-site-footer__note">{t("footer.requests")}</p>
        <p className="fpm-site-footer__note">{t("footer.cssProbe")}</p>
      </div>
    </footer>
  );
}
