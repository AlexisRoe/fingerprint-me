import { Container } from "minerva-ui-lib/components/container";
import { Section } from "minerva-ui-lib/components/section";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "minerva-ui-lib/components/table";
import { BellIcon, LinkIcon, RefreshCwIcon, UserIcon } from "minerva-ui-lib/icons";
import {
  FeatureCard,
  FeatureCardDescription,
  FeatureCardHeader,
  FeatureCardTitle,
  FeatureCardView,
} from "minerva-ui-lib/minerva/feature-card";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import { useTranslation } from "react-i18next";
import { COOKIE_COMPARISON_ROWS, MEANING_ITEMS } from "@/home/constants/home-content.constants";
import { IconTile } from "@/shared/components/icon-tile/icon-tile.component";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { cx } from "@/shared/utils/cx.utils";

/** The decorative icon of each card. */
const CARD_ICONS = {
  survivesClearing: RefreshCwIcon,
  linksSites: LinkIcon,
  silent: BellIcon,
  protects: UserIcon,
} as const satisfies Record<(typeof MEANING_ITEMS)[number], typeof LinkIcon>;

/** What a visitor can do about a cookie and about a fingerprint, as a small table. */
function CookieComparison() {
  const { t } = useTranslation();

  return (
    <Table aria-label={t("meaning.comparison.label")}>
      <TableHeader>
        <TableRow>
          <TableHead className="ps-0">{t("meaning.comparison.action")}</TableHead>
          <TableHead>{t("meaning.comparison.cookie")}</TableHead>
          <TableHead>{t("meaning.comparison.fingerprint")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {COOKIE_COMPARISON_ROWS.map((row) => (
          <TableRow key={row}>
            <TableHead scope="row" className="whitespace-normal ps-0">
              {t(`meaning.comparison.rows.${row}.action`)}
            </TableHead>
            <TableCell className="whitespace-normal">
              {t(`meaning.comparison.rows.${row}.cookie`)}
            </TableCell>
            <TableCell className="whitespace-normal">
              {t(`meaning.comparison.rows.${row}.fingerprint`)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * "What fingerprinting means for you": one large card on how a fingerprint differs from a cookie, with
 * a comparison of the two, and three small ones (it links sites, happens silently, but also protects
 * accounts).
 */
export function Meaning() {
  const { t } = useTranslation();
  const titleId = `${SECTION_IDS.meaning}-title`;
  const [largest] = MEANING_ITEMS;

  return (
    <Section id={SECTION_IDS.meaning} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <SectionHeader eyebrow={t("meaning.eyebrow")} title={t("meaning.title")} titleId={titleId}>
          {t("meaning.lead")}
        </SectionHeader>
        <div className="grid gap-6 lg:grid-cols-3">
          {MEANING_ITEMS.map((item) => {
            const Icon = CARD_ICONS[item];
            return (
              <FeatureCard
                key={item}
                data-testid="meaning-card"
                className={cx(undefined, [
                  "lg:col-span-full lg:grid lg:grid-cols-2 lg:items-center lg:gap-12",
                  item === largest,
                ])}
              >
                <FeatureCardHeader>
                  <IconTile>
                    <Icon />
                  </IconTile>
                  <FeatureCardTitle render={(props) => <h3 {...props} />}>
                    {t(`meaning.items.${item}.title`)}
                  </FeatureCardTitle>
                  <FeatureCardDescription>{t(`meaning.items.${item}.text`)}</FeatureCardDescription>
                </FeatureCardHeader>
                {item === largest && (
                  <FeatureCardView>
                    <CookieComparison />
                  </FeatureCardView>
                )}
              </FeatureCard>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
