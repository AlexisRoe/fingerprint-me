import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useFingerprint } from "@/fingerprint/hooks/use-fingerprint.hook";
import { LIVE_SIGNALS_SHOWN } from "@/technical/constants/live-reading.constants";
import { idSignals, serverViewOf } from "@/technical/services/live-reading.service";
import type { NamedIdSignal, ServerView } from "@/technical/types/live-reading.types";

/** What {@link useLiveReading} returns. */
export interface UseLiveReadingReturn {
  /** Whether the browser has been read at least once; the rest is empty until then. */
  ready: boolean;
  /** The signals that give away the most, of those that make up the ID. */
  signals: readonly NamedIdSignal[];
  /** How many more signals make up the ID. */
  more: number;
  /** The browser ID grouped for reading; `null` when none could be made or while reading. */
  displayId: string | null;
  /** Identifying information of all signals in the ID, in bits. */
  bits: number;
  /** What the server saw; `null` when it could not be reached. */
  server: ServerView | null;
}

/**
 * The visitor's own reading as the live views in "Under the hood" show it. During "Read again" the
 * last reading stays until the new one is there.
 *
 * @example
 * const { ready, signals, more, displayId } = useLiveReading();
 */
export function useLiveReading(): UseLiveReadingReturn {
  const { t } = useTranslation();
  const { status, definitions, results, serverInfo, displayId, bits } = useFingerprint();
  const all = useMemo(() => idSignals(definitions, results), [definitions, results]);

  return {
    ready: status === "done" || results.length > 0,
    signals: all
      .slice(0, LIVE_SIGNALS_SHOWN)
      .map((signal) => ({ ...signal, name: t(`signals.items.${signal.id}.name`) })),
    more: Math.max(all.length - LIVE_SIGNALS_SHOWN, 0),
    displayId,
    bits,
    server: serverInfo && serverViewOf(serverInfo),
  };
}
