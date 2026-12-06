/** Video asked about in every decoding and encoding question: Full HD at 30 frames per second. */
const FULL_HD = { width: 1920, height: 1080, bitrate: 5_000_000, framerate: 30 } as const;

/** Audio asked about in every decoding question: stereo at 48 kHz. */
const STEREO = { channels: "2", bitrate: 128_000, samplerate: 48_000 } as const;

/**
 * Formats whose decoding is asked about, keyed by the name used in the reading. Whether the answer is
 * "power efficient" shows hardware decoding, which depends on the graphics chip.
 */
export const DECODING_CONFIGS = {
  h264: { type: "file", video: { contentType: 'video/mp4; codecs="avc1.42E01E"', ...FULL_HD } },
  hevc: { type: "file", video: { contentType: 'video/mp4; codecs="hvc1.1.6.L93.B0"', ...FULL_HD } },
  vp9: { type: "file", video: { contentType: 'video/webm; codecs="vp09.00.10.08"', ...FULL_HD } },
  av1: { type: "file", video: { contentType: 'video/mp4; codecs="av01.0.05M.08"', ...FULL_HD } },
  opus: { type: "file", audio: { contentType: 'audio/webm; codecs="opus"', ...STEREO } },
  aac: { type: "file", audio: { contentType: 'audio/mp4; codecs="mp4a.40.2"', ...STEREO } },
} as const satisfies Readonly<Record<string, MediaDecodingConfiguration>>;

/** Formats whose recording is asked about; a power-efficient answer shows a hardware encoder. */
export const ENCODING_CONFIGS = {
  vp8: { type: "record", video: { contentType: "video/webm; codecs=vp8", ...FULL_HD } },
  vp9: { type: "record", video: { contentType: "video/webm; codecs=vp9", ...FULL_HD } },
  h264: { type: "record", video: { contentType: "video/mp4; codecs=avc1.42E01E", ...FULL_HD } },
  av1: { type: "record", video: { contentType: "video/mp4; codecs=av01.0.05M.08", ...FULL_HD } },
} as const satisfies Readonly<Record<string, MediaEncodingConfiguration>>;

/** Copy-protection (DRM) systems asked about, keyed by the name used in the reading. */
export const DRM_KEY_SYSTEMS = {
  widevine: "com.widevine.alpha",
  playready: "com.microsoft.playready",
  fairplay: "com.apple.fps",
  clearkey: "org.w3.clearkey",
} as const;

/** How each DRM system is named on the card. */
export const DRM_LABELS: Readonly<Record<keyof typeof DRM_KEY_SYSTEMS, string>> = {
  widevine: "Widevine",
  playready: "PlayReady",
  fairplay: "FairPlay",
  clearkey: "Clear Key",
};

/**
 * What a DRM system must offer to count: any common initialisation format and H.264 video. Only access
 * is requested; no licence is fetched and nothing is played.
 */
export const DRM_CONFIG: readonly MediaKeySystemConfiguration[] = [
  {
    initDataTypes: ["cenc", "sinf", "skd", "keyids"],
    videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }],
  },
];
