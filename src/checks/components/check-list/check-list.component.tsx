import { Badge } from "minerva-ui-lib/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "minerva-ui-lib/components/card";
import { Container } from "minerva-ui-lib/components/container";
import { Section } from "minerva-ui-lib/components/section";
import { Text } from "minerva-ui-lib/components/text";
import {
  CheckIcon,
  CircleQuestionMarkIcon,
  ClockIcon,
  InfoIcon,
  TriangleAlertIcon,
} from "minerva-ui-lib/icons";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { useChecks } from "@/checks/hooks/use-checks.hook";
import type { CheckOutcome } from "@/checks/types/check.types";
import { SECTION_IDS } from "@/shared/constants/sections.constants";

/** What a check's badge says about it: its outcome, or that it waits for the reading. */
type BadgeState = CheckOutcome | "pending";

/** How a badge looks. */
interface BadgeLook {
  /** How much it stands out. */
  variant: ComponentProps<typeof Badge>["variant"];
  /** The decorative icon before the words. */
  Icon: typeof CheckIcon;
}

/** How the badge of each state looks. A mismatch stands out most; the words carry the meaning. */
const BADGES = {
  mismatch: { variant: "default", Icon: TriangleAlertIcon },
  consistent: { variant: "secondary", Icon: CheckIcon },
  info: { variant: "outline", Icon: InfoIcon },
  unknown: { variant: "outline", Icon: CircleQuestionMarkIcon },
  pending: { variant: "outline", Icon: ClockIcon },
} as const satisfies Record<BadgeState, BadgeLook>;

/** Props of {@link CheckCard}. */
interface CheckCardProps {
  /** The question the check answers. */
  title: string;
  /** Decides the badge's icon and how much it stands out. */
  state: BadgeState;
  /** The outcome in words. */
  label: string;
  /** What the check found; left out while it waits for the reading. */
  message?: string;
  /** Why the check matters. */
  why: string;
}

/** One check as a list item: title, outcome, finding and reason. */
function CheckCard({ title, state, label, message, why }: CheckCardProps) {
  const { variant, Icon } = BADGES[state];

  return (
    <li className="flex" data-testid="check-item">
      <Card size="sm" className="w-full">
        <CardHeader>
          <div>
            <Badge variant={variant}>
              <Icon />
              {label}
            </Badge>
          </div>
          <CardTitle render={(props) => <h3 {...props} />}>{title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {message && <Text size="label">{message}</Text>}
          <Text size="label" className="text-muted-foreground">
            {why}
          </Text>
        </CardContent>
      </Card>
    </li>
  );
}

/**
 * "Does your browser tell a consistent story?": every consistency check with its outcome (written
 * out, with a decorative icon), what it found and why it matters, plus how many came out
 * consistent. While the browser is read, each check already shows its title as "Waiting", so the page
 * keeps its height; screen readers hear the summary once it is there.
 */
export function CheckList() {
  const { t } = useTranslation();
  const { ready, checks, consistent, pending } = useChecks();
  const titleId = `${SECTION_IDS.checks}-title`;

  return (
    <Section id={SECTION_IDS.checks} aria-labelledby={titleId} aria-busy={!ready}>
      <Container className="flex flex-col gap-12">
        <div className="flex flex-col items-center gap-4 text-center">
          <SectionHeader eyebrow={t("checks.eyebrow")} title={t("checks.title")} titleId={titleId}>
            {t("checks.lead")}
          </SectionHeader>
          <Text className="font-medium" aria-live="polite">
            {ready
              ? t("checks.summary", { consistent, total: checks.length })
              : t("checks.reading")}
          </Text>
        </div>
        <ul className="grid list-none auto-rows-fr gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ready
            ? checks.map((check) => (
                <CheckCard
                  key={check.id}
                  title={t(`checks.items.${check.id}.title`)}
                  state={check.outcome}
                  label={t(`checks.outcomes.${check.outcome}`)}
                  message={t(`checks.messages.${check.message}`, { ...check.params })}
                  why={t(`checks.items.${check.id}.why`)}
                />
              ))
            : pending.map((id) => (
                <CheckCard
                  key={id}
                  title={t(`checks.items.${id}.title`)}
                  state="pending"
                  label={t("checks.pending")}
                  why={t(`checks.items.${id}.why`)}
                />
              ))}
        </ul>
      </Container>
    </Section>
  );
}
