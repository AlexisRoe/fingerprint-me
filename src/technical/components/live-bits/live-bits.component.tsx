import { Meter, MeterLabel, MeterValue } from "minerva-ui-lib/components/meter";
import { Text } from "minerva-ui-lib/components/text";
import { useTranslation } from "react-i18next";
import { LiveView } from "@/technical/components/live-view/live-view.component";
import { useLiveReading } from "@/technical/hooks/use-live-reading.hook";

/** The visitor's signals that give away the most, each with its bits as a bar, and the total. */
export function LiveBits() {
  const { t } = useTranslation();
  const { ready, signals, more, bits } = useLiveReading();
  const longest = signals[0]?.bits ?? 1;

  return (
    <LiveView ready={ready}>
      {signals.length === 0 ? (
        <Text size="label">{t("technical.underTheHood.live.nothing")}</Text>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {signals.map((signal) => {
              const value = t("technical.underTheHood.live.bits", { count: signal.bits });
              return (
                <Meter
                  key={signal.id}
                  value={signal.bits}
                  max={longest}
                  getAriaValueText={() => value}
                >
                  <MeterLabel>{signal.name}</MeterLabel>
                  <MeterValue className="ms-auto">{() => value}</MeterValue>
                </Meter>
              );
            })}
          </div>
          <p className="flex flex-wrap justify-between gap-x-4 text-label">
            <span className="text-muted-foreground">
              {more > 0 && t("technical.underTheHood.live.more", { count: more })}
            </span>
            <span className="font-medium">
              {t("technical.underTheHood.live.total", { count: bits })}
            </span>
          </p>
        </>
      )}
    </LiveView>
  );
}
