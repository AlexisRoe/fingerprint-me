import { Container } from "minerva-ui-lib/components/container";
import { Link } from "minerva-ui-lib/components/link";
import { Section } from "minerva-ui-lib/components/section";
import { Text } from "minerva-ui-lib/components/text";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { useFurtherReading } from "@/technical/hooks/use-further-reading.hook";

/**
 * "Further reading", the page's last section: studies, standards and guides on fingerprinting, each
 * with its publisher, a one-sentence description and the day the link was added. Links open in a new
 * tab without opener or referrer.
 */
export function FurtherReading() {
  const { t } = useTranslation();
  const { items } = useFurtherReading();
  const titleId = `${SECTION_IDS.furtherReading}-title`;

  return (
    <Section id={SECTION_IDS.furtherReading} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader
          eyebrow={t("technical.furtherReading.eyebrow")}
          title={t("technical.furtherReading.title")}
          titleId={titleId}
          align="start"
        >
          {t("technical.furtherReading.lead")}
        </SectionHeader>
        <ul className="grid list-none gap-x-12 md:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-1 border-t border-border py-6">
              <Link href={item.url} target="_blank" className="self-start font-medium">
                {item.title}
              </Link>
              <Text size="label">{item.publisher}</Text>
              <Text className="text-muted-foreground">{item.description}</Text>
              <Text size="caption" className="text-muted-foreground">
                <time dateTime={item.addedOnIso}>
                  {t("technical.furtherReading.addedOn", { date: item.addedOn })}
                </time>
              </Text>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
