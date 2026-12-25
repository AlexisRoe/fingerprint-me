import { buttonVariants } from "minerva-ui-lib/components/button";
import { Container } from "minerva-ui-lib/components/container";
import { Heading } from "minerva-ui-lib/components/heading";
import { Link } from "minerva-ui-lib/components/link";
import { Section } from "minerva-ui-lib/components/section";
import { Text } from "minerva-ui-lib/components/text";
import { useTranslation } from "react-i18next";
import { FingerprintDrawing } from "@/fingerprint/components/fingerprint-drawing/fingerprint-drawing.component";
import { IdCard } from "@/fingerprint/components/id-card/id-card.component";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { SECTION_IDS } from "@/shared/constants/sections.constants";

/**
 * The opening section: what the page shows (the page's only `h1`), links to the signal explorer and
 * to the ways to avoid fingerprinting, a large drawing of the visitor's own fingerprint, and the ID card
 * below. Its `id` is the target of "Your
 * fingerprint" in the navigation.
 */
export function Hero() {
  const { t } = useTranslation();
  const { total, strokes, status } = useFingerprint();
  const titleId = `${SECTION_IDS.fingerprint}-title`;

  return (
    <Section id={SECTION_IDS.fingerprint} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-6 text-center lg:items-start lg:text-start">
            <Heading level={1} size="display" stepDown id={titleId}>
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
          <div className="flex justify-center" data-testid="hero-drawing">
            <FingerprintDrawing strokes={strokes} pending={status !== "done"} size="large" />
          </div>
        </div>
        <IdCard />
      </Container>
    </Section>
  );
}
