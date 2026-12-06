import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { useGpuTiming } from "@/signals/webgpu-timing/hooks/use-gpu-timing.hook";
import "@/signals/webgpu-timing/components/gpu-timing-card/gpu-timing-card.component.css";

/**
 * "Experimental: how your graphics chip keeps time": explains the research on WebGPU compute
 * timing and offers the opt-in test behind a button. Nothing runs before the click; the button waits
 * for the browser to be read and is disabled while the test runs or without WebGPU (with the reason
 * written next to it). Shows each run's signature, how alike the runs are, the median time and the
 * adapter, or why the test did not finish. Never part of the ID or the bits.
 */
export function GpuTimingCard() {
  const { t } = useTranslation();
  const { available, readingDone, running, canRun, result, summary, size, run } = useGpuTiming();
  const titleId = `${SECTION_IDS.gpuTiming}-title`;
  const block = t("gpuTiming.block", { returnObjects: true });

  return (
    <section id={SECTION_IDS.gpuTiming} className="fpm-gpu-timing" aria-labelledby={titleId}>
      <div className="fpm-gpu-timing__card">
        <div className="fpm-gpu-timing__head">
          <h2 id={titleId} className="fpm-gpu-timing__title">
            {t("gpuTiming.title")}
          </h2>
          <p className="fpm-gpu-timing__badge">{t("gpuTiming.badge")}</p>
        </div>
        <p className="fpm-gpu-timing__text">{t("gpuTiming.lead")}</p>
        <p className="fpm-gpu-timing__text">
          {t("gpuTiming.how", {
            levels: t("gpuTiming.levels", { count: size.levels }),
            runs: t("gpuTiming.runs", { count: size.runs }),
            seconds: t("gpuTiming.seconds", { count: size.seconds }),
          })}
        </p>

        <div className="fpm-gpu-timing__actions">
          <button
            type="button"
            className="fpm-gpu-timing__button"
            disabled={!canRun}
            aria-busy={running}
            onClick={() => void run()}
          >
            {running
              ? t("gpuTiming.running")
              : result
                ? t("gpuTiming.runAgain")
                : t("gpuTiming.run")}
          </button>
          {!available && <p className="fpm-gpu-timing__note">{t("gpuTiming.noWebGpu")}</p>}
          {available && !readingDone && (
            <p className="fpm-gpu-timing__note">{t("gpuTiming.waiting")}</p>
          )}
        </div>

        <div className="fpm-gpu-timing__result" aria-live="polite">
          {summary ? (
            <>
              <ul className="fpm-gpu-timing__signatures">
                {summary.signatures.map((signature, index) => (
                  // Runs are fixed in order and never reordered.
                  // biome-ignore lint/suspicious/noArrayIndexKey: the run number is the identity
                  <li key={index} className="fpm-gpu-timing__signature">
                    {t("gpuTiming.signature", { run: index + 1, signature })}
                  </li>
                ))}
              </ul>
              <p className="fpm-gpu-timing__text">
                {t("gpuTiming.similarity", { percent: summary.similarityPercent })}{" "}
                {t("gpuTiming.median", { ms: summary.medianDispatchMs })}
              </p>
              <p className="fpm-gpu-timing__text">
                {summary.allSame ? t("gpuTiming.same") : t("gpuTiming.different")}
              </p>
              <p className="fpm-gpu-timing__note">
                {summary.adapter
                  ? t("gpuTiming.adapter", { adapter: summary.adapter })
                  : t("gpuTiming.adapterHidden")}
              </p>
              {summary.software && (
                <p className="fpm-gpu-timing__note">{t("gpuTiming.software")}</p>
              )}
            </>
          ) : (
            result &&
            result.status !== "ok" && (
              <p className="fpm-gpu-timing__text">
                {t(`gpuTiming.status.${result.status}`, { count: size.seconds })}
              </p>
            )
          )}
        </div>

        <h3 className="fpm-gpu-timing__subtitle">{t("gpuTiming.blockTitle")}</h3>
        <ul className="fpm-gpu-timing__block">
          {block.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
