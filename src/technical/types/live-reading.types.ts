import type { SignalId } from "@/signals/types/signal.types";

/** One signal that counts towards the visitor's ID, for the live views. */
export interface IdSignal {
  /** Which signal. */
  id: SignalId;
  /** SHA-256 (hex) of its raw value. */
  hash: string;
  /** Its rough identifying information in bits. */
  bits: number;
}

/** An {@link IdSignal} with its translated name. */
export interface NamedIdSignal extends IdSignal {
  /** Translated name of the signal. */
  name: string;
}

/** What the edge worker saw of the visitor, ready to show; a part is `null` when it is not known. */
export interface ServerView {
  /** City and country code, e.g. `"Berlin, DE"`. */
  place: string | null;
  /** The organisation that runs the visitor's network. */
  provider: string | null;
  /** HTTP and TLS version, e.g. `"HTTP/3 · TLSv1.3"`. */
  connection: string | null;
  /** IATA code of the Cloudflare data centre that answered, e.g. `"FRA"`. */
  dataCentre: string | null;
}
