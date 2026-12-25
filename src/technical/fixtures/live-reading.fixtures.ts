import type { SignalDefinition, SignalId, SignalReading } from "@/signals/types/signal.types";

/** A signal worth `entropyBits` that reads as `reading`. */
function signal(
  id: SignalId,
  entropyBits: number,
  reading: SignalReading,
  partOfId = true,
): SignalDefinition {
  return {
    id,
    category: "device",
    source: "script",
    identifies: 1,
    stability: 1,
    entropyBits,
    partOfId,
    collect: async () => reading,
  };
}

/** A successful reading of `value`. */
const read = (value: string): SignalReading => ({
  status: "ok",
  value,
  summary: { key: "cpuCores", params: { count: 8 } },
});

/**
 * Six signals of which five make up the ID, weakest first: fonts 8, canvas 7, cpu 3, screen 2 and
 * timezone 1 bit. The location is worth the most but is not part of the ID.
 */
export const LIVE_DEFINITIONS: readonly SignalDefinition[] = [
  signal("timezone", 1, read("Europe/Berlin")),
  signal("screen", 2, read("1280x800")),
  signal("cpu", 3, read("8")),
  signal("canvas", 7, read("drawing")),
  signal("fonts", 8, read("Arial")),
  signal("location", 20, read("Berlin"), false),
];

/** A browser that refuses to be read. */
export const BLOCKED_DEFINITIONS: readonly SignalDefinition[] = [
  signal("cpu", 3, { status: "blocked" }),
];
