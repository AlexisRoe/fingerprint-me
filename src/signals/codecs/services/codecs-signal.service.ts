import { PLAYBACK_TYPES, RECORDING_TYPES } from "@/signals/codecs/constants/codecs.constants";
import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the codecs signal uses. */
export interface CodecsSource {
  /** The page's `document`, to create a media element to ask. */
  document?: Pick<Document, "createElement">;
  /** `MediaRecorder`; missing in some browsers. */
  MediaRecorder?: {
    /** Whether a type can be recorded. */
    isTypeSupported: (type: string) => boolean;
  };
}

/**
 * Asks which audio and video formats the browser can play (`""`, `"maybe"` or `"probably"` per type)
 * and record. The card shows how many of the tested formats work. `unsupported` without a document.
 *
 * @example
 * await collectCodecs(); // summary "17 of 24 media formats"
 */
export async function collectCodecs(
  source: CodecsSource = globalThis as unknown as CodecsSource,
): Promise<SignalReading> {
  if (!source.document) return { status: "unsupported" };
  const video = source.document.createElement("video");
  const playback = Object.fromEntries(
    PLAYBACK_TYPES.map((type) => [type, video.canPlayType(type)]),
  );
  const recorder = source.MediaRecorder;
  const recording = recorder
    ? Object.fromEntries(RECORDING_TYPES.map((type) => [type, recorder.isTypeSupported(type)]))
    : null;

  const supported =
    Object.values(playback).filter((answer) => answer !== "").length +
    Object.values(recording ?? {}).filter(Boolean).length;
  const tested = PLAYBACK_TYPES.length + (recording ? RECORDING_TYPES.length : 0);

  return {
    status: "ok",
    value: { playback, recording },
    summary: { key: "codecs", params: { supported, tested } },
  };
}
