import { idComponents } from "@/fingerprint/services/fingerprint-id.service";
import type { InfoResponse } from "@/shared/types/api.types";
import type { SignalDefinition, SignalResult } from "@/signals/types/signal.types";
import type { IdSignal, ServerView } from "@/technical/types/live-reading.types";

/**
 * The signals that make up the visitor's ID, those that give away the most first; equal ones keep the
 * order of `definitions`. Signals that were not read, or that the browser randomises, are left out.
 *
 * @example
 * idSignals(SIGNAL_DEFINITIONS, results)[0]; // { id: "canvas", hash: "9f86d0…", bits: 8 }
 */
export function idSignals(
  definitions: readonly SignalDefinition[],
  results: readonly SignalResult[],
): IdSignal[] {
  const hashes = new Map(idComponents(definitions, results).map(({ id, hash }) => [id, hash]));
  return definitions
    .flatMap(({ id, entropyBits }) => {
      const hash = hashes.get(id);
      return hash ? [{ id, hash, bits: entropyBits }] : [];
    })
    .sort((a, b) => b.bits - a.bits);
}

/** The known parts joined by `separator`, or `null` when none is known. */
function joinKnown(parts: readonly (string | null)[], separator: string): string | null {
  return parts.filter(Boolean).join(separator) || null;
}

/**
 * The part of the edge worker's answer that people recognise themselves in: place, provider, kind of
 * connection and data centre.
 *
 * @example
 * serverViewOf(info); // { place: "Berlin, DE", provider: "Deutsche Telekom AG", … }
 */
export function serverViewOf({ location, network, connection }: InfoResponse): ServerView {
  return {
    place: joinKnown([location.city, location.country], ", "),
    provider: network.asOrganization,
    connection: joinKnown([connection.httpProtocol, connection.tlsVersion], " · "),
    dataCentre: network.colo,
  };
}
