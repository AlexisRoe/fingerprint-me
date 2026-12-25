import { Meter } from "minerva-ui-lib/components/meter";
import { Text } from "minerva-ui-lib/components/text";
import { CheckIcon, MinusIcon } from "minerva-ui-lib/icons";
import { useTranslation } from "react-i18next";
import { useBitsScale } from "@/fingerprint/hooks/use-bits-scale.hook";

/**
 * The visitor's identifying power as a scale: a bar with "You" above its end, marks for the bits that
 * single out one person in a village, a city and the whole world, and a list that says which of them
 * the visitor's bits reach. Stands at 0 until the browser has been read.
 */
export function BitsScale() {
  const { t } = useTranslation();
  const { reading, scale } = useBitsScale();

  return (
    <div className="flex flex-col gap-6" data-testid="bits-scale">
      <div className="flex flex-col gap-2">
        <Text size="label" className="font-medium">
          {t("card.power")}
        </Text>
        {/* As wide as the filled part, so its end stands above the end of the bar. */}
        <p
          className="flex min-w-fit justify-end gap-1.5 whitespace-nowrap text-label"
          style={{ inlineSize: `${scale.position}%` }}
          aria-live="polite"
          data-testid="bits-you"
        >
          <span className="font-medium">{t("card.you")}</span>
          <span>{reading ? "…" : t("card.powerValue", { count: scale.bits })}</span>
        </p>
        <Meter
          max={scale.max}
          value={scale.bits}
          getAriaValueText={() => t("card.powerValue", { count: scale.bits })}
          aria-label={t("card.powerMeter", { bits: scale.bits, max: scale.max })}
        />
        <div aria-hidden="true" className="relative h-7">
          {scale.landmarks.map((landmark) => (
            <span
              key={landmark.id}
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1 font-mono text-caption"
              style={{ insetInlineStart: `${landmark.position}%` }}
              data-testid="bits-mark"
            >
              <span className="h-2 border-s border-foreground" />
              {landmark.bits}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Text size="label">{t("card.landmarksTitle")}</Text>
        <ul className="flex list-none flex-col gap-2 text-label">
          {scale.landmarks.map((landmark) => {
            const Icon = landmark.reached ? CheckIcon : MinusIcon;
            return (
              <li key={landmark.id} className="flex items-center gap-3">
                <Icon label={t(landmark.reached ? "card.reached" : "card.notReached")} />
                <span className="w-14 shrink-0 font-medium">
                  {t("card.landmarkBits", { count: landmark.bits })}
                </span>
                <span>{t(`card.landmarks.${landmark.id}`)}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
