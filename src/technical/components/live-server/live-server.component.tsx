import {
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
} from "minerva-ui-lib/components/description-list";
import { Text } from "minerva-ui-lib/components/text";
import { UntrustedText } from "minerva-ui-lib/security";
import { useTranslation } from "react-i18next";
import { LiveView } from "@/technical/components/live-view/live-view.component";
import { useLiveReading } from "@/technical/hooks/use-live-reading.hook";

/** The rows, in display order: each a part of what the server saw and the key of its name. */
const ROWS = ["place", "provider", "connection", "dataCentre"] as const;

/** What the edge worker saw of the visitor's request, or that it could not be reached. */
export function LiveServer() {
  const { t } = useTranslation();
  const { ready, server } = useLiveReading();

  return (
    <LiveView ready={ready}>
      {server ? (
        <DescriptionList>
          {ROWS.map((row) => {
            const value = server[row];
            return (
              <DescriptionItem key={row}>
                <DescriptionTerm>{t(`technical.underTheHood.live.${row}`)}</DescriptionTerm>
                <DescriptionDetails>
                  {value ? (
                    <UntrustedText text={value} />
                  ) : (
                    t("technical.underTheHood.live.unknown")
                  )}
                </DescriptionDetails>
              </DescriptionItem>
            );
          })}
        </DescriptionList>
      ) : (
        <Text size="label">{t("technical.underTheHood.live.unreachable")}</Text>
      )}
    </LiveView>
  );
}
