import { Alert, AlertTitle } from "minerva-ui-lib/components/alert";
import { Button } from "minerva-ui-lib/components/button";
import { Card, CardContent, CardFooter, CardHeader } from "minerva-ui-lib/components/card";
import { Container } from "minerva-ui-lib/components/container";
import { Heading } from "minerva-ui-lib/components/heading";
import { Section } from "minerva-ui-lib/components/section";
import { Spinner } from "minerva-ui-lib/components/spinner";
import { Text } from "minerva-ui-lib/components/text";
import { InfoFlag } from "minerva-ui-lib/minerva/info-flag";
import { useTranslation } from "react-i18next";
import { SECTION_IDS } from "@/shared/constants/sections.constants";
import { useGpuTiming } from "@/signals/webgpu-timing/hooks/use-gpu-timing.hook";

/**
 * "Experimental: how your graphics chip keeps time": explains the research on WebGPU compute
 * timing and offers the opt-in test behind a button. Nothing runs before the click; the button waits
 * for the browser to be read and is disabled while the test runs or without WebGPU (with the reason
 * written next to it). Shows each run's signature, how alike the runs are, the median time and the
 * adapter, or why the test did not finish. Never part of the ID or the bits.
 */
export function GpuTimingCard() {
  const { t } = useTranslation();
  const { available, readingDone, running, canRun, result, summary, size, run } = useGpuTiming();
  const titleId = `${SECTION_IDS.gpuTiming}-title`;
  const block = t("gpuTiming.block", { returnObjects: true });
  const runLabel = result ? t("gpuTiming.runAgain") : t("gpuTiming.run");

  return (
    <Section id={SECTION_IDS.gpuTiming} aria-labelledby={titleId}>
      <Container>
        <Card className="mx-auto max-w-3xl">
          <CardHeader>
            <div>
              <InfoFlag>{t("gpuTiming.badge")}</InfoFlag>
            </div>
            <Heading level={2} size="title" id={titleId}>
              {t("gpuTiming.title")}
            </Heading>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Text>{t("gpuTiming.lead")}</Text>
            <Text>
              {t("gpuTiming.how", {
                levels: t("gpuTiming.levels", { count: size.levels }),
                runs: t("gpuTiming.runs", { count: size.runs }),
                seconds: t("gpuTiming.seconds", { count: size.seconds }),
              })}
            </Text>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                disabled={!canRun}
                aria-busy={running}
                onClick={() => void run()}
              >
                {running && <Spinner aria-hidden="true" />}
                {running ? t("gpuTiming.running") : runLabel}
              </Button>
              {!available && <Text size="label">{t("gpuTiming.noWebGpu")}</Text>}
              {available && !readingDone && <Text size="label">{t("gpuTiming.waiting")}</Text>}
            </div>
            <div
              className="flex flex-col gap-3 empty:hidden"
              aria-live="polite"
              data-testid="gpu-timing-result"
            >
              {summary && (
                <>
                  <ul className="flex list-none flex-col gap-1">
                    {summary.signatures.map((signature, index) => (
                      // Runs are fixed in order and never reordered.
                      // biome-ignore lint/suspicious/noArrayIndexKey: the run number is the identity
                      <li key={index} className="font-mono text-label wrap-anywhere">
                        {t("gpuTiming.signature", { run: index + 1, signature })}
                      </li>
                    ))}
                  </ul>
                  <Text>
                    {t("gpuTiming.similarity", { percent: summary.similarityPercent })}{" "}
                    {t("gpuTiming.median", { ms: summary.medianDispatchMs })}
                  </Text>
                  <Text>{summary.allSame ? t("gpuTiming.same") : t("gpuTiming.different")}</Text>
                  <Text size="label" className="text-muted-foreground">
                    {summary.adapter
                      ? t("gpuTiming.adapter", { adapter: summary.adapter })
                      : t("gpuTiming.adapterHidden")}
                  </Text>
                  {summary.software && (
                    <Text size="label" className="text-muted-foreground">
                      {t("gpuTiming.software")}
                    </Text>
                  )}
                </>
              )}
              {!summary && result && result.status !== "ok" && (
                // The live region around it announces the message, so the alert itself stays quiet.
                <Alert variant="error" role="note">
                  <AlertTitle>
                    {t(`gpuTiming.status.${result.status}`, { count: size.seconds })}
                  </AlertTitle>
                </Alert>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex-col items-start">
            <h3 className="font-medium">{t("gpuTiming.blockTitle")}</h3>
            <ul className="list-disc ps-5 text-label">
              {block.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </CardFooter>
        </Card>
      </Container>
    </Section>
  );
}
