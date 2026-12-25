import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "minerva-ui-lib/components/description-list";
import {
  StatCard,
  StatCardContent,
  StatCardHeader,
  StatCardTitle,
  StatCardValue,
} from "minerva-ui-lib/minerva/stat-card";
import { useTranslation } from "react-i18next";
import { BitsScale } from "@/fingerprint/components/bits-scale/bits-scale.component";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { formatSummary } from "@/signals/utils/format-summary.utils";

/**
 * The hero's ID card: the browser ID, how many signals were read, the recognised browser, where the
 * visitor seems to be (the IP location, or the device's time zone when no location is known), and the
 * identifying power on a scale. Shows a reading state until the browser has been read; screen readers
 * hear the result once it is there.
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
  const facts = [
    {
      id: "signals",
      term: t("card.signalsRead"),
      details: `${fingerprint.signalsRead} / ${fingerprint.total}`,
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
    <StatCard className="w-full" aria-busy={reading} data-testid="id-card">
      <StatCardHeader>
        <StatCardTitle>{t("card.idLabel")}</StatCardTitle>
      </StatCardHeader>
      <StatCardContent className="grid gap-8 lg:grid-cols-2 lg:gap-12">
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
        <BitsScale />
      </StatCardContent>
    </StatCard>
  );
}
