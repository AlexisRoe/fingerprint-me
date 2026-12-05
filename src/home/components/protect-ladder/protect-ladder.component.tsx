import { useTranslation } from "react-i18next";
import { PROTECTION_LADDER } from "@/home/constants/home-content.constants";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import "@/home/components/protect-ladder/protect-ladder.component.css";

/**
 * "Ways to avoid it, from extreme to light": the defences ranked from the strongest (Tor Browser) to
 * the lightest (everyday habits), each with what it does, what it costs and a strength bar.
 */
export function ProtectLadder() {
  const { t } = useTranslation();
  const titleId = `${SECTION_IDS.protect}-title`;

  return (
    <section id={SECTION_IDS.protect} className="fpm-protect-ladder" aria-labelledby={titleId}>
      <div className="fpm-protect-ladder__intro">
        <h2 id={titleId} className="fpm-protect-ladder__title">
          {t("protect.title")}
        </h2>
        <p className="fpm-protect-ladder__lead">{t("protect.lead")}</p>
      </div>
      <ol className="fpm-protect-ladder__list">
        {PROTECTION_LADDER.map((rung, index) => (
          <li key={rung.id} className="fpm-protect-ladder__rung">
            <span className="fpm-protect-ladder__rank" aria-hidden="true">
              {PROTECTION_LADDER.length - index}
            </span>
            <div className="fpm-protect-ladder__body">
              <h3 className="fpm-protect-ladder__name">{t(`protect.rungs.${rung.id}.name`)}</h3>
              <p className="fpm-protect-ladder__description">
                {t(`protect.rungs.${rung.id}.description`)}
              </p>
            </div>
            <p className="fpm-protect-ladder__cost">{t(`protect.rungs.${rung.id}.cost`)}</p>
            <meter
              className="fpm-protect-ladder__bar"
              min={0}
              max={100}
              value={rung.strength}
              aria-label={t("protect.strength", { value: rung.strength })}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
