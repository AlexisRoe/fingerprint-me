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
  /** `RTCRtpSender`; missing where WebRTC is switched off. */
  RTCRtpSender?: {
    /** The codecs a call can send, in the browser's order of preference; `null` when unknown. */
    getCapabilities: (kind: "audio" | "video") => RtcCapabilities | null;
  };
}

/** What `RTCRtpSender.getCapabilities` answers; only the codec list is read. */
interface RtcCapabilities {
  /** Supported codecs; the same MIME type repeats with different parameters. */
  codecs?: ReadonlyArray<{
    /** E.g. `"video/AV1"`. */
    mimeType?: string;
  }>;
}

/** The MIME types a WebRTC sender offers for `kind`, first occurrence only, in the browser's order. */
function rtcCodecs(source: CodecsSource, kind: "audio" | "video"): string[] | null {
  const capabilities = source.RTCRtpSender?.getCapabilities(kind);
  if (!capabilities?.codecs) return null;
  const types = capabilities.codecs.flatMap(({ mimeType }) =>
    typeof mimeType === "string" ? [mimeType] : [],
  );
  return [...new Set(types)];
}

/** The WebRTC codec lists, or `null` without `RTCRtpSender` or when it throws. */
function readRtcCodecs(source: CodecsSource): { audio: string[]; video: string[] } | null {
  try {
    const audio = rtcCodecs(source, "audio");
    const video = rtcCodecs(source, "video");
    return audio && video ? { audio, video } : null;
  } catch {
    return null;
  }
}

/**
 * Asks which audio and video formats the browser can play (`""`, `"maybe"` or `"probably"` per type)
 * and record, and which codecs a video call (WebRTC) can send, in the browser's order of preference,
 * which shows hardware encoders. The card shows how many of the tested playback and recording formats
 * work. `unsupported` without a document.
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
    value: { playback, recording, rtc: readRtcCodecs(source) },
    summary: { key: "codecs", params: { supported, tested } },
  };
}
