import { buttonVariants } from "minerva-ui-lib/components/button";
import { Container } from "minerva-ui-lib/components/container";
import { Heading } from "minerva-ui-lib/components/heading";
import { Link } from "minerva-ui-lib/components/link";
import { Section } from "minerva-ui-lib/components/section";
import { Text } from "minerva-ui-lib/components/text";
import { useTranslation } from "react-i18next";
import { IdCard } from "@/fingerprint/components/id-card/id-card.component";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { SECTION_IDS } from "@/shared/constants/sections.constants";

/**
 * The opening section: what the page shows (the page's only `h1`), links to the signal explorer and
 * to the ways to avoid fingerprinting, and the visitor's ID card. Its `id` is the target of "Your
 * fingerprint" in the navigation.
 */
export function Hero() {
  const { t } = useTranslation();
  const { total } = useFingerprint();
  const titleId = `${SECTION_IDS.fingerprint}-title`;

  return (
    <Section id={SECTION_IDS.fingerprint} aria-labelledby={titleId}>
      <Container className="flex flex-col items-center gap-12">
        <div className="flex flex-col items-center gap-6 text-center">
          <Heading level={1} size="display" stepDown id={titleId} className="max-w-4xl">
            {t("hero.title")}
          </Heading>
          <Text className="max-w-2xl text-muted-foreground">{t("hero.lead")}</Text>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href={`#${SECTION_IDS.signals}`} className={`${buttonVariants()} no-underline`}>
              {t("hero.inspect", { count: total })}
            </Link>
            <Link
              href={`#${SECTION_IDS.protect}`}
              className={`${buttonVariants({ variant: "secondary" })} no-underline`}
            >
              {t("hero.ctaAvoid")}
            </Link>
          </div>
        </div>
        <IdCard />
      </Container>
    </Section>
  );
}
