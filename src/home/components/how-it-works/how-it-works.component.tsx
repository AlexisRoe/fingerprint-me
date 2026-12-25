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
import { HOW_IT_WORKS_ITEMS } from "@/home/constants/home-content.constants";
import { SECTION_IDS } from "@/shared/constants/sections.constants";

/**
 * "How this page works": three short explanations of the page's honesty promises (built like a real
 * tracker, nothing stored, what the small server part does).
 */
export function HowItWorks() {
  const { t } = useTranslation();
  const titleId = `${SECTION_IDS.how}-title`;

  return (
    <Section id={SECTION_IDS.how} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader title={t("how.title")} titleId={titleId} />
        <div className="grid gap-6 lg:grid-cols-3">
          {HOW_IT_WORKS_ITEMS.map((item) => (
            <FeatureCard key={item} data-testid="how-item">
              <FeatureCardHeader>
                <FeatureCardTitle render={(props) => <h3 {...props} />}>
                  {t(`how.items.${item}.title`)}
                </FeatureCardTitle>
                <FeatureCardDescription>{t(`how.items.${item}.text`)}</FeatureCardDescription>
              </FeatureCardHeader>
            </FeatureCard>
          ))}
        </div>
      </Container>
    </Section>
  );
}
