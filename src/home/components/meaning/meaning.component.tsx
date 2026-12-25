import { Container } from "minerva-ui-lib/components/container";
import { Section } from "minerva-ui-lib/components/section";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardHeader,
  FeatureCardTitle,
} from "minerva-ui-lib/minerva/feature-card";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import { useTranslation } from "react-i18next";
import { MEANING_ITEMS } from "@/home/constants/home-content.constants";
import { SECTION_IDS } from "@/shared/constants/sections.constants";

/**
 * "What fingerprinting means for you": four cards on why a fingerprint differs from a cookie (it
 * survives clearing, links sites, happens silently, but also protects accounts).
 */
export function Meaning() {
  const { t } = useTranslation();
  const titleId = `${SECTION_IDS.meaning}-title`;

  return (
    <Section id={SECTION_IDS.meaning} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader title={t("meaning.title")} titleId={titleId}>
          {t("meaning.lead")}
        </SectionHeader>
        <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MEANING_ITEMS.map((item) => (
            <FeatureCard key={item} data-testid="meaning-card">
              <FeatureCardHeader>
                <FeatureCardTitle render={(props) => <h3 {...props} />}>
                  {t(`meaning.items.${item}.title`)}
                </FeatureCardTitle>
                <FeatureCardDescription>{t(`meaning.items.${item}.text`)}</FeatureCardDescription>
              </FeatureCardHeader>
            </FeatureCard>
          ))}
        </div>
      </Container>
    </Section>
  );
}
