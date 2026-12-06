import { useTranslation } from "react-i18next";
import { FingerprintDrawing } from "@/fingerprint/components/fingerprint-drawing/fingerprint-drawing.component";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { formatSummary } from "@/signals/utils/format-summary.utils";
import "@/fingerprint/components/id-card/id-card.component.css";

/**
 * The hero's ID card: the browser ID with its drawing, how many signals were read, the identifying
 * power in bits (with a bar), the recognised browser and where the visitor
 * seems to be (the IP location, or the device's time zone when no location is known). Shows a reading state
 * until the browser has been read; screen readers hear the result once it is there.
 */
export function IdCard() {
  const { t } = useTranslation();
  const fingerprint = useFingerprint();
  const reading = fingerprint.status !== "done";
  const browser = fingerprint.browser;
  const whereabouts = reading ? null : fingerprint.whereabouts;
  const browserName = browser?.browser
    ? [browser.browser, browser.version?.split(".")[0]].filter(Boolean).join(" ")
    : null;

  return (
    <div className="fpm-id-card" aria-busy={reading}>
      <div className="fpm-id-card__drawing">
        <FingerprintDrawing strokes={fingerprint.strokes} pending={reading} />
        <span className="fpm-id-card__drawing-label" aria-hidden="true">
          {t("card.drawn")}
        </span>
      </div>
      <div className="fpm-id-card__body" aria-live="polite">
        <div className="fpm-id-card__identity">
          <p className="fpm-id-card__label">{t("card.idLabel")}</p>
          <p className="fpm-id-card__id">
            {reading ? t("card.reading") : (fingerprint.displayId ?? "–")}
          </p>
        </div>
        <dl className="fpm-id-card__stats">
          <div>
            <dt className="fpm-id-card__label">{t("card.signalsRead")}</dt>
            <dd className="fpm-id-card__stat">
              {reading ? "…" : `${fingerprint.signalsRead} / ${fingerprint.total}`}
            </dd>
          </div>
          <div>
            <dt className="fpm-id-card__label">{t("card.power")}</dt>
            <dd className="fpm-id-card__stat">
              {reading ? "…" : t("card.powerValue", { count: fingerprint.bits })}
            </dd>
          </div>
          <div>
            <dt className="fpm-id-card__label">{t("card.browser")}</dt>
            <dd className="fpm-id-card__value">
              {reading
                ? "…"
                : browserName
                  ? t("card.browserValue", { browser: browserName, os: browser?.os ?? "?" })
                  : t("card.unknownBrowser")}
            </dd>
          </div>
          <div>
            <dt className="fpm-id-card__label">
              {t(whereabouts?.kind === "timezone" ? "card.timezone" : "card.location")}
            </dt>
            <dd className="fpm-id-card__value fpm-id-card__value--accent">
              {reading
                ? "…"
                : whereabouts
                  ? formatSummary(whereabouts.summary, t)
                  : t("card.locationUnknown")}
            </dd>
          </div>
        </dl>
        <div className="fpm-id-card__power">
          <meter
            className="fpm-id-card__bar"
            min={0}
            max={fingerprint.maxBits}
            value={reading ? 0 : Math.min(fingerprint.bits, fingerprint.maxBits)}
            aria-label={t("card.powerMeter", { bits: fingerprint.bits, max: fingerprint.maxBits })}
          />
          <p className="fpm-id-card__note">{t("card.bitsNote", { count: fingerprint.bits })}</p>
        </div>
      </div>
    </div>
  );
}
