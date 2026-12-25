import { Button } from "minerva-ui-lib/components/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "minerva-ui-lib/components/card";
import { Checkbox } from "minerva-ui-lib/components/checkbox";
import { Container } from "minerva-ui-lib/components/container";
import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "minerva-ui-lib/components/description-list";
import { Field, FieldDescription, FieldLabel } from "minerva-ui-lib/components/field";
import { Input } from "minerva-ui-lib/components/input";
import { Section } from "minerva-ui-lib/components/section";
import { Text } from "minerva-ui-lib/components/text";
import { SectionHeader } from "minerva-ui-lib/minerva/section-header";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useBehaviourDemo } from "@/behaviour/hooks/use-behaviour-demo.hook";
import { SECTION_IDS } from "@/shared/constants/sections.constants";

/** One measured figure. */
interface Figure {
  /** What was measured. */
  term: string;
  /** The measurement in words, with its unit. */
  details: string;
}

/** Props of {@link Figures}. */
interface FiguresProps {
  /** The figures to list, in order. */
  figures: readonly Figure[];
}

/** Measured figures as names and values. */
function Figures({ figures }: FiguresProps) {
  return (
    <DescriptionList>
      {figures.map((figure) => (
        <DescriptionItem key={figure.term}>
          <DescriptionTerm>{figure.term}</DescriptionTerm>
          <DescriptionDetails>{figure.details}</DescriptionDetails>
        </DescriptionItem>
      ))}
    </DescriptionList>
  );
}

/**
 * "How you type and move": the opt-in behaviour demo. A sentence to type and an area to move the
 * pointer in, each listened to only there; below them the typing rhythm (key holds and gaps), the
 * pointer movement (speed, straightness, timeless jumps) and an explained guess whether a person or
 * a script made them. "Type it again" compares two attempts; a checkbox puts the result into the
 * copied report (off by default); "Forget my input" clears everything.
 */
export function BehaviourDemo() {
  const { t } = useTranslation();
  const demo = useBehaviourDemo();
  const titleId = `${SECTION_IDS.behaviour}-title`;
  const areaHintId = useId();
  const { rhythm, pointerFigures: figures, likelihood } = demo;

  return (
    <Section id={SECTION_IDS.behaviour} aria-labelledby={titleId}>
      <Container className="flex flex-col gap-12">
        <div className="flex flex-col items-center gap-4 text-center">
          <SectionHeader
            eyebrow={t("behaviour.eyebrow")}
            title={t("behaviour.title")}
            titleId={titleId}
          >
            {t("behaviour.lead")}
          </SectionHeader>
          <Text className="max-w-xl">{t("behaviour.privacy")}</Text>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle render={(props) => <h3 {...props} />}>
                {t("behaviour.typingTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Field>
                <Text size="label">{t("behaviour.sentenceLabel")}</Text>
                <FieldDescription translate="no">{t("behaviour.sentence")}</FieldDescription>
                <FieldLabel>{t("behaviour.fieldLabel")}</FieldLabel>
                <Input
                  key={demo.attempt}
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  {...demo.fieldHandlers}
                />
              </Field>
              <Text size="label" aria-live="polite">
                {t("behaviour.keys", { keys: demo.keys, needed: demo.keysNeeded })}
              </Text>
              {rhythm && (
                <Figures
                  figures={[
                    {
                      term: t("behaviour.dwell"),
                      details: t("behaviour.duration", { ...rhythm.dwell }),
                    },
                    {
                      term: t("behaviour.flight"),
                      details: t("behaviour.duration", { ...rhythm.flight }),
                    },
                  ]}
                />
              )}
              {demo.alikePercent !== null && (
                <Text>{t("behaviour.alike", { percent: demo.alikePercent })}</Text>
              )}
              <Button
                variant="secondary"
                className="self-start"
                disabled={!rhythm}
                onClick={demo.nextAttempt}
              >
                {t("behaviour.again")}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle render={(props) => <h3 {...props} />}>
                {t("behaviour.pointerTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div
                className="grid h-56 touch-none place-items-center rounded-lg border border-dashed border-input p-4 select-none"
                aria-describedby={areaHintId}
                {...demo.areaHandlers}
              >
                <p id={areaHintId} className="max-w-sm text-center text-muted-foreground">
                  {t("behaviour.area")}
                </p>
              </div>
              <Text size="label" aria-live="polite">
                {t("behaviour.samples", { samples: demo.samples, needed: demo.samplesNeeded })}
              </Text>
              {figures && (
                <Figures
                  figures={[
                    {
                      term: t("behaviour.speed"),
                      details:
                        figures.speedPerSecond === null
                          ? t("behaviour.speedNone")
                          : t("behaviour.speedValue", {
                              speed: figures.speedPerSecond,
                              variation: figures.variationPercent ?? 0,
                            }),
                    },
                    {
                      term: t("behaviour.straight"),
                      details:
                        figures.straightPercent === null
                          ? t("behaviour.straightNone")
                          : t("behaviour.straightValue", { percent: figures.straightPercent }),
                    },
                    {
                      term: t("behaviour.instant"),
                      details: t("behaviour.instantValue", { percent: figures.instantPercent }),
                    },
                  ]}
                />
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle render={(props) => <h3 {...props} />}>
              {t("behaviour.verdictTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Text size="quote" aria-live="polite">
              {t(`behaviour.verdicts.${likelihood.verdict}`)}
            </Text>
            {likelihood.reasons.length > 0 && (
              <ul className="list-disc ps-5">
                {likelihood.reasons.map((reason) => (
                  <li key={reason}>{t(`behaviour.reasons.${reason}`)}</li>
                ))}
              </ul>
            )}
            <Text size="label" className="text-muted-foreground">
              {t("behaviour.heuristic")}
            </Text>
          </CardContent>
          <CardFooter className="justify-between">
            <Field>
              <FieldLabel className="flex items-center gap-2">
                <Checkbox
                  checked={demo.includeInReport}
                  onCheckedChange={(checked) => demo.setIncludeInReport(checked)}
                />
                {t("behaviour.include")}
              </FieldLabel>
            </Field>
            <Button variant="secondary" onClick={demo.clear}>
              {t("behaviour.clear")}
            </Button>
          </CardFooter>
        </Card>
      </Container>
    </Section>
  );
}
