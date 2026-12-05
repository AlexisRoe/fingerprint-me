/** Media types tested for playback with `canPlayType`; differences reveal browser, version and OS. */
export const PLAYBACK_TYPES = [
  'audio/ogg; codecs="vorbis"',
  'audio/ogg; codecs="opus"',
  'audio/mp4; codecs="mp4a.40.2"',
  'audio/mp4; codecs="flac"',
  'audio/mp4; codecs="ec-3"',
  "audio/mpeg",
  "audio/wav",
  "audio/x-m4a",
  "audio/aac",
  'video/mp4; codecs="avc1.42E01E"',
  'video/mp4; codecs="hev1.1.6.L93.B0"',
  'video/mp4; codecs="av01.0.05M.08"',
  'video/webm; codecs="vp8, vorbis"',
  'video/webm; codecs="vp9"',
  'video/webm; codecs="av01.0.05M.08"',
  'video/ogg; codecs="theora"',
  "application/vnd.apple.mpegurl",
  "video/x-matroska",
] as const;

/** Media types tested for recording with `MediaRecorder.isTypeSupported`. */
export const RECORDING_TYPES = [
  "video/webm; codecs=vp8",
  "video/webm; codecs=vp9",
  "video/webm; codecs=h264",
  "video/mp4; codecs=avc1",
  "audio/webm; codecs=opus",
  "audio/mp4",
] as const;
