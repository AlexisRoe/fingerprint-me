import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useBehaviourDemo } from "@/behaviour/hooks/use-behaviour-demo.hook";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import "@/behaviour/components/behaviour-demo/behaviour-demo.component.css";

/**
 * "How you type and move": the opt-in behaviour demo. A sentence to type and an area to move the
 * pointer in, each listened to only there; below them the typing rhythm (key holds and gaps), the
 * pointer movement (speed, straightness, timeless jumps) and an explained guess whether a person or
 * a script made them. "Type it again" compares two attempts; a checkbox puts the result into the
 * copied report (off by default); "Forget my input" clears everything.
 */
export function BehaviourDemo() {
  const { t } = useTranslation();
  const demo = useBehaviourDemo();
  const titleId = `${SECTION_IDS.behaviour}-title`;
  const fieldId = useId();
  const sentenceId = useId();
  const areaHintId = useId();
  const includeId = useId();
  const { rhythm, pointerFigures: figures, likelihood } = demo;

  return (
    <section id={SECTION_IDS.behaviour} className="fpm-behaviour" aria-labelledby={titleId}>
      <div className="fpm-behaviour__inner">
        <div className="fpm-behaviour__intro">
          <h2 id={titleId} className="fpm-behaviour__title">
            {t("behaviour.title")}
          </h2>
          <p className="fpm-behaviour__lead">{t("behaviour.lead")}</p>
          <p className="fpm-behaviour__privacy">{t("behaviour.privacy")}</p>
        </div>

        <div className="fpm-behaviour__panels">
          <div className="fpm-behaviour__panel">
            <h3 className="fpm-behaviour__panel-title">{t("behaviour.typingTitle")}</h3>
            <p className="fpm-behaviour__label">{t("behaviour.sentenceLabel")}</p>
            <p id={sentenceId} className="fpm-behaviour__sentence" translate="no">
              {t("behaviour.sentence")}
            </p>
            <label htmlFor={fieldId} className="fpm-behaviour__label">
              {t("behaviour.fieldLabel")}
            </label>
            <input
              key={demo.attempt}
              id={fieldId}
              type="text"
              className="fpm-behaviour__field"
              aria-describedby={sentenceId}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              {...demo.fieldHandlers}
            />
            <p className="fpm-behaviour__progress" aria-live="polite">
              {t("behaviour.keys", { keys: demo.keys, needed: demo.keysNeeded })}
            </p>
            {rhythm && (
              <dl className="fpm-behaviour__figures">
                <dt>{t("behaviour.dwell")}</dt>
                <dd>{t("behaviour.duration", { ...rhythm.dwell })}</dd>
                <dt>{t("behaviour.flight")}</dt>
                <dd>{t("behaviour.duration", { ...rhythm.flight })}</dd>
              </dl>
            )}
            {demo.alikePercent !== null && (
              <p className="fpm-behaviour__alike">
                {t("behaviour.alike", { percent: demo.alikePercent })}
              </p>
            )}
            <button
              type="button"
              className="fpm-behaviour__button"
              disabled={!rhythm}
              onClick={demo.nextAttempt}
            >
              {t("behaviour.again")}
            </button>
          </div>

          <div className="fpm-behaviour__panel">
            <h3 className="fpm-behaviour__panel-title">{t("behaviour.pointerTitle")}</h3>
            <div
              className="fpm-behaviour__area"
              aria-describedby={areaHintId}
              {...demo.areaHandlers}
            >
              <p id={areaHintId} className="fpm-behaviour__area-hint">
                {t("behaviour.area")}
              </p>
            </div>
            <p className="fpm-behaviour__progress" aria-live="polite">
              {t("behaviour.samples", { samples: demo.samples, needed: demo.samplesNeeded })}
            </p>
            {figures && (
              <dl className="fpm-behaviour__figures">
                <dt>{t("behaviour.speed")}</dt>
                <dd>
                  {figures.speedPerSecond === null
                    ? t("behaviour.speedNone")
                    : t("behaviour.speedValue", {
                        speed: figures.speedPerSecond,
                        variation: figures.variationPercent ?? 0,
                      })}
                </dd>
                <dt>{t("behaviour.straight")}</dt>
                <dd>
                  {figures.straightPercent === null
                    ? t("behaviour.straightNone")
                    : t("behaviour.straightValue", { percent: figures.straightPercent })}
                </dd>
                <dt>{t("behaviour.instant")}</dt>
                <dd>{t("behaviour.instantValue", { percent: figures.instantPercent })}</dd>
              </dl>
            )}
          </div>
        </div>

        <div className={`fpm-behaviour__verdict fpm-behaviour__verdict--${likelihood.verdict}`}>
          <h3 className="fpm-behaviour__panel-title">{t("behaviour.verdictTitle")}</h3>
          <p className="fpm-behaviour__verdict-text" aria-live="polite">
            {t(`behaviour.verdicts.${likelihood.verdict}`)}
          </p>
          {likelihood.reasons.length > 0 && (
            <ul className="fpm-behaviour__reasons">
              {likelihood.reasons.map((reason) => (
                <li key={reason}>{t(`behaviour.reasons.${reason}`)}</li>
              ))}
            </ul>
          )}
          <p className="fpm-behaviour__note">{t("behaviour.heuristic")}</p>
        </div>

        <div className="fpm-behaviour__actions">
          <div className="fpm-behaviour__include">
            <input
              id={includeId}
              type="checkbox"
              className="fpm-behaviour__checkbox"
              checked={demo.includeInReport}
              onChange={(event) => demo.setIncludeInReport(event.target.checked)}
            />
            <label htmlFor={includeId}>{t("behaviour.include")}</label>
          </div>
          <button type="button" className="fpm-behaviour__button" onClick={demo.clear}>
            {t("behaviour.clear")}
          </button>
        </div>
      </div>
    </section>
  );
}
