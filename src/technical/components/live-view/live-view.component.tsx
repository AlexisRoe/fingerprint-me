import { Spinner } from "minerva-ui-lib/components/spinner";
import { Text } from "minerva-ui-lib/components/text";
import { FeatureCardView } from "minerva-ui-lib/minerva/feature-card";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** Props of {@link LiveView}. */
export interface LiveViewProps {
  /** Whether the browser has been read; a spinner stands in for the content until then. */
  ready: boolean;
  /** What the visitor's own reading shows. */
  children: ReactNode;
}

/**
 * The frame of a live view in a card of "Under the hood": says that what it shows is the
 * visitor's own reading.
 */
export function LiveView({ ready, children }: LiveViewProps) {
  const { t } = useTranslation();

  return (
    <FeatureCardView
      className="flex flex-col gap-4 rounded-lg border border-border p-4"
      data-testid="live-view"
    >
      <Text size="caption" className="text-muted-foreground">
        {t("technical.underTheHood.live.label")}
      </Text>
      {ready ? children : <Spinner />}
    </FeatureCardView>
  );
}
