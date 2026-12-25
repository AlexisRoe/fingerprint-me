import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "minerva-ui-lib/components/description-list";
import { Meter } from "minerva-ui-lib/components/meter";
import { Text } from "minerva-ui-lib/components/text";
import {
  StatCard,
  StatCardContent,
  StatCardHeader,
  StatCardTitle,
  StatCardValue,
} from "minerva-ui-lib/minerva/stat-card";
import { useTranslation } from "react-i18next";
import { FingerprintDrawing } from "@/fingerprint/components/fingerprint-drawing/fingerprint-drawing.component";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { formatSummary } from "@/signals/utils/format-summary.utils";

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
  const bits = reading ? 0 : Math.min(fingerprint.bits, fingerprint.maxBits);
  const facts = [
    {
      id: "signals",
      term: t("card.signalsRead"),
      details: `${fingerprint.signalsRead} / ${fingerprint.total}`,
    },
    {
      id: "power",
      term: t("card.power"),
      details: t("card.powerValue", { count: fingerprint.bits }),
    },
    {
      id: "browser",
      term: t("card.browser"),
      details: browserName
        ? t("card.browserValue", { browser: browserName, os: browser?.os ?? "?" })
        : t("card.unknownBrowser"),
    },
    {
      id: "whereabouts",
      term: t(whereabouts?.kind === "timezone" ? "card.timezone" : "card.location"),
      details: whereabouts ? formatSummary(whereabouts.summary, t) : t("card.locationUnknown"),
    },
  ];

  return (
    <StatCard className="w-full max-w-3xl" aria-busy={reading} data-testid="id-card">
      <StatCardHeader>
        <StatCardTitle>{t("card.idLabel")}</StatCardTitle>
      </StatCardHeader>
      <StatCardContent className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8">
        <div className="justify-self-center">
          <FingerprintDrawing strokes={fingerprint.strokes} pending={reading} />
        </div>
        <div className="flex min-w-0 flex-col gap-4" aria-live="polite">
          <StatCardValue data-testid="browser-id">
            {reading ? t("card.reading") : (fingerprint.displayId ?? "–")}
          </StatCardValue>
          <DescriptionList>
            {facts.map((fact) => (
              <DescriptionItem key={fact.id}>
                <DescriptionTerm>{fact.term}</DescriptionTerm>
                <DescriptionDetails>{reading ? "…" : fact.details}</DescriptionDetails>
              </DescriptionItem>
            ))}
          </DescriptionList>
        </div>
        <div className="flex flex-col gap-3 sm:col-span-full">
          <Meter
            max={fingerprint.maxBits}
            value={bits}
            getAriaValueText={() => t("card.powerValue", { count: bits })}
            aria-label={t("card.powerMeter", { bits: fingerprint.bits, max: fingerprint.maxBits })}
          />
          <Text size="label" className="text-muted-foreground">
            {t("card.bitsNote", { count: fingerprint.bits })}
          </Text>
        </div>
      </StatCardContent>
    </StatCard>
  );
}
