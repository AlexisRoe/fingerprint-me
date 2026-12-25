import { Text } from "minerva-ui-lib/components/text";
import { useTranslation } from "react-i18next";
import { LiveView } from "@/technical/components/live-view/live-view.component";
import { LIVE_HASH_LENGTH } from "@/technical/constants/live-reading.constants";
import { useLiveReading } from "@/technical/hooks/use-live-reading.hook";

/** The start of the hashes of the visitor's strongest signals, and the ID they lead to. */
export function LiveHashes() {
  const { t } = useTranslation();
  const { ready, signals, more, displayId } = useLiveReading();

  return (
    <LiveView ready={ready}>
      <ul className="flex list-none flex-col gap-2 text-label">
        {signals.map((signal) => (
          <li key={signal.id} className="flex flex-wrap justify-between gap-x-4">
            <span>{signal.name}</span>
            <span className="font-mono">{signal.hash.slice(0, LIVE_HASH_LENGTH)}…</span>
          </li>
        ))}
        {more > 0 && (
          <li className="text-muted-foreground">
            {t("technical.underTheHood.live.more", { count: more })}
          </li>
        )}
      </ul>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-border pt-4">
        <Text size="label" render={<span />} className="font-medium">
          {t("technical.underTheHood.live.yourId")}
        </Text>
        <span className="font-mono" data-testid="live-id">
          {displayId ?? t("technical.underTheHood.live.noId")}
        </span>
      </p>
    </LiveView>
  );
}
