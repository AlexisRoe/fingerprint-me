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
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { useUnderTheHood } from "@/technical/hooks/use-under-the-hood.hook";

/**
 * "Under the hood": how the page works technically (reading pipeline, hashing and ID, entropy, edge
 * worker, reverse DNS, CSS-only probe, consistency checks, security model), for developers and the
 * curious. The target of the header's "Under
 * the hood" link.
 */
export function UnderTheHood() {
  const { t } = useTranslation();
  const { items } = useUnderTheHood();
  const titleId = `${SECTION_IDS.technical}-title`;

  return (
    <Section id={SECTION_IDS.technical} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader title={t("technical.underTheHood.title")} titleId={titleId}>
          {t("technical.underTheHood.lead")}
        </SectionHeader>
        <div className="grid gap-6 md:grid-cols-2">
          {items.map((item) => (
            <FeatureCard key={item.id} data-testid="technical-item">
              <FeatureCardHeader>
                <FeatureCardTitle render={(props) => <h3 {...props} />}>
                  {item.title}
                </FeatureCardTitle>
                <FeatureCardDescription>{item.text}</FeatureCardDescription>
              </FeatureCardHeader>
            </FeatureCard>
          ))}
        </div>
      </Container>
    </Section>
  );
}
