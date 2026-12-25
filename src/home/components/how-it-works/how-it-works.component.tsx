import { Container } from "minerva-ui-lib/components/container";
import { Section } from "minerva-ui-lib/components/section";
import { Text } from "minerva-ui-lib/components/text";
import { GlobeIcon, SearchIcon, TrashIcon } from "minerva-ui-lib/icons";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import {
  WorkflowStep,
  WorkflowStepContent,
  WorkflowStepHeader,
  WorkflowSteps,
  WorkflowStepTitle,
} from "minerva-ui-lib/minerva/workflow-steps";
import { useTranslation } from "react-i18next";
import { HOW_IT_WORKS_ITEMS } from "@/home/constants/home-content.constants";
import { SECTION_IDS } from "@/shared/constants/sections.constants";

/** The decorative icon of each step. */
const STEP_ICONS = {
  tracker: SearchIcon,
  server: GlobeIcon,
  nothingStored: TrashIcon,
} as const satisfies Record<(typeof HOW_IT_WORKS_ITEMS)[number], typeof SearchIcon>;

/**
 * "How this page works": what happens during a visit as three connected steps (the page reads like a
 * real tracker, the small server part adds what it sees, nothing is kept), beside the headline.
 */
export function HowItWorks() {
  const { t } = useTranslation();
  const titleId = `${SECTION_IDS.how}-title`;

  return (
    <Section id={SECTION_IDS.how} aria-labelledby={titleId}>
      <Container className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <SectionHeader
          eyebrow={t("how.eyebrow")}
          title={t("how.title")}
          titleId={titleId}
          align="start"
        >
          {t("how.lead")}
        </SectionHeader>
        <WorkflowSteps>
          {HOW_IT_WORKS_ITEMS.map((item) => {
            const Icon = STEP_ICONS[item];
            return (
              <WorkflowStep key={item} data-testid="how-item">
                <WorkflowStepHeader icon={<Icon />}>
                  <WorkflowStepTitle render={(props) => <h3 {...props} />}>
                    {t(`how.items.${item}.title`)}
                  </WorkflowStepTitle>
                </WorkflowStepHeader>
                <WorkflowStepContent>
                  <Text>{t(`how.items.${item}.text`)}</Text>
                </WorkflowStepContent>
              </WorkflowStep>
            );
          })}
        </WorkflowSteps>
      </Container>
    </Section>
  );
}
