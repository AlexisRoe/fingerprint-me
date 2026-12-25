import { Container } from "minerva-ui-lib/components/container";
import { Heading } from "minerva-ui-lib/components/heading";
import { Meter } from "minerva-ui-lib/components/meter";
import { Section } from "minerva-ui-lib/components/section";
import { Text } from "minerva-ui-lib/components/text";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import { StepNumeral } from "minerva-ui-lib/minerva/step-numeral";
import { useTranslation } from "react-i18next";
import { PROTECTION_LADDER } from "@/home/constants/home-content.constants";
import { SECTION_IDS } from "@/shared/constants/sections.constants";

/**
 * "Ways to avoid it, from extreme to light": the defences ranked from the strongest (Tor Browser) to
 * the lightest (everyday habits), each with what it does, what it costs and a strength bar.
 */
export function ProtectLadder() {
  const { t } = useTranslation();
  const titleId = `${SECTION_IDS.protect}-title`;

  return (
    <Section id={SECTION_IDS.protect} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader
          eyebrow={t("protect.eyebrow")}
          title={t("protect.title")}
          titleId={titleId}
          align="start"
        >
          {t("protect.lead")}
        </SectionHeader>
        {/* One grid for the whole ladder, passed down to every rung, so its columns line up. */}
        <ol className="grid list-none grid-cols-[auto_minmax(0,1fr)] border-t border-border lg:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_16rem]">
          {PROTECTION_LADDER.map((rung, index) => (
            <li
              key={rung.id}
              className="col-span-full grid grid-cols-subgrid items-start gap-x-6 gap-y-2 border-b border-border py-6"
            >
              <StepNumeral
                aria-hidden="true"
                data-testid="rung-rank"
                className="col-start-1 row-start-1 self-center"
              >
                {PROTECTION_LADDER.length - index}
              </StepNumeral>
              <Heading level={3} data-testid="rung-name" className="col-start-2 row-start-1">
                {t(`protect.rungs.${rung.id}.name`)}
              </Heading>
              <Text data-testid="rung-description" className="col-start-2">
                {t(`protect.rungs.${rung.id}.description`)}
              </Text>
              <Text
                data-testid="rung-cost"
                className="col-start-2 text-muted-foreground lg:col-start-3 lg:row-start-2"
              >
                {t(`protect.rungs.${rung.id}.cost`)}
              </Text>
              <Meter
                value={rung.strength}
                aria-label={t("protect.strength", { value: rung.strength })}
                data-testid="rung-bar"
                className="col-start-2 mt-2 w-full lg:col-start-4 lg:row-start-2"
              />
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
