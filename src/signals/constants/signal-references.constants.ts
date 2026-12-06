import type { SignalId } from "@/signals/types/signal.types";
import type { SpecReference } from "@/signals/types/signal-reference.types";

/**
 * Hosts a {@link SpecReference} may point to: standards bodies and the specification sites they run.
 * A host matches itself and its subdomains. Guarded by `signal-references.constants.test.ts`.
 */
export const SPEC_REFERENCE_HOSTS: readonly string[] = [
  "w3.org",
  "w3c.github.io",
  "wicg.github.io",
  "webaudio.github.io",
  "webassembly.github.io",
  "whatwg.org",
  "rfc-editor.org",
  "ietf.org",
  "tc39.es",
  "khronos.org",
  "unicode.org",
  "iana.org",
];

const HTML_CANVAS: SpecReference = {
  title: "HTML Living Standard: The canvas element",
  publisher: "WHATWG",
  url: "https://html.spec.whatwg.org/multipage/canvas.html",
};
const WEBGL: SpecReference = {
  title: "WebGL Specification 1.0",
  publisher: "Khronos Group",
  url: "https://registry.khronos.org/webgl/specs/latest/1.0/",
};
const WEB_AUDIO: SpecReference = {
  title: "Web Audio API",
  publisher: "W3C",
  url: "https://www.w3.org/TR/webaudio/",
};
const CSSOM_VIEW: SpecReference = {
  title: "CSSOM View Module",
  publisher: "W3C",
  url: "https://www.w3.org/TR/cssom-view-1/",
};
const HTML_SYSTEM_STATE: SpecReference = {
  title: "HTML Living Standard: System state and capabilities (navigator)",
  publisher: "WHATWG",
  url: "https://html.spec.whatwg.org/multipage/system-state.html",
};
const WEBRTC: SpecReference = {
  title: "WebRTC: Real-Time Communication in Browsers",
  publisher: "W3C",
  url: "https://www.w3.org/TR/webrtc/",
};
const MEDIA_QUERIES_4: SpecReference = {
  title: "Media Queries Level 4",
  publisher: "W3C",
  url: "https://www.w3.org/TR/mediaqueries-4/",
};
const ECMA_262: SpecReference = {
  title: "ECMAScript Language Specification (ECMA-262)",
  publisher: "Ecma TC39",
  url: "https://tc39.es/ecma262/",
};
const WEB_IDL: SpecReference = {
  title: "Web IDL",
  publisher: "WHATWG",
  url: "https://webidl.spec.whatwg.org/",
};

/**
 * The official specifications behind each signal, for the card's "Technical details". Keyed by every
 * {@link SignalId}, so a new signal without references does not compile; the test also requires at
 * least one entry each, `https:` URLs and an allowlisted host ({@link SPEC_REFERENCE_HOSTS}). All URLs
 * were checked to resolve when added.
 */
export const SIGNAL_REFERENCES: Readonly<Record<SignalId, readonly SpecReference[]>> = {
  canvas: [HTML_CANVAS],
  webgl: [
    WEBGL,
    {
      title: "WEBGL_debug_renderer_info extension",
      publisher: "Khronos Group",
      url: "https://registry.khronos.org/webgl/extensions/WEBGL_debug_renderer_info/",
    },
  ],
  webglRender: [WEBGL],
  webgpu: [{ title: "WebGPU", publisher: "W3C", url: "https://www.w3.org/TR/webgpu/" }],
  audio: [WEB_AUDIO],
  audioDevice: [WEB_AUDIO],
  emoji: [
    CSSOM_VIEW,
    {
      title: "Unicode Technical Standard #51: Unicode Emoji",
      publisher: "Unicode Consortium",
      url: "https://www.unicode.org/reports/tr51/",
    },
  ],
  fonts: [
    {
      title: "CSS Fonts Module Level 4",
      publisher: "W3C",
      url: "https://www.w3.org/TR/css-fonts-4/",
    },
    HTML_CANVAS,
  ],
  ip: [
    {
      title: "RFC 791: Internet Protocol",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc791",
    },
    {
      title: "RFC 8200: Internet Protocol, Version 6 (IPv6) Specification",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc8200",
    },
    {
      title: "RFC 1035: Domain Names – Implementation and Specification (PTR records)",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc1035",
    },
    {
      title: "RFC 8484: DNS Queries over HTTPS (DoH)",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc8484",
    },
  ],
  location: [
    {
      title: "RFC 8805: A Format for Self-Published IP Geolocation Feeds",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc8805",
    },
  ],
  tls: [
    {
      title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc8446",
    },
    { title: "RFC 9114: HTTP/3", publisher: "IETF", url: "https://www.rfc-editor.org/rfc/rfc9114" },
  ],
  rtt: [
    {
      title: "RFC 9293: Transmission Control Protocol (TCP)",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc9293",
    },
    {
      title: "RFC 9000: QUIC: A UDP-Based Multiplexed and Secure Transport",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc9000",
    },
    { title: "Resource Timing", publisher: "W3C", url: "https://www.w3.org/TR/resource-timing/" },
  ],
  webrtc: [
    WEBRTC,
    {
      title: "RFC 8445: Interactive Connectivity Establishment (ICE)",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc8445",
    },
    {
      title: "RFC 8489: Session Traversal Utilities for NAT (STUN)",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc8489",
    },
  ],
  screen: [CSSOM_VIEW],
  window: [
    CSSOM_VIEW,
    {
      title: "Screen Orientation",
      publisher: "W3C",
      url: "https://www.w3.org/TR/screen-orientation/",
    },
  ],
  cpu: [
    {
      title: "HTML Living Standard: navigator.hardwareConcurrency",
      publisher: "WHATWG",
      url: "https://html.spec.whatwg.org/multipage/workers.html",
    },
    { title: "Device Memory", publisher: "W3C", url: "https://www.w3.org/TR/device-memory/" },
  ],
  touch: [
    {
      title: "Pointer Events Level 3",
      publisher: "W3C",
      url: "https://www.w3.org/TR/pointerevents3/",
    },
    MEDIA_QUERIES_4,
  ],
  mediaDevices: [
    {
      title: "Media Capture and Streams",
      publisher: "W3C",
      url: "https://www.w3.org/TR/mediacapture-streams/",
    },
    {
      title: "Permissions Policy",
      publisher: "W3C",
      url: "https://www.w3.org/TR/permissions-policy-1/",
    },
  ],
  battery: [
    { title: "Battery Status API", publisher: "W3C", url: "https://www.w3.org/TR/battery-status/" },
  ],
  version: [
    HTML_SYSTEM_STATE,
    {
      title: "User-Agent Client Hints",
      publisher: "W3C WICG",
      url: "https://wicg.github.io/ua-client-hints/",
    },
    {
      title: "RFC 9110: HTTP Semantics (User-Agent)",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc9110",
    },
  ],
  cssFeatures: [
    {
      title: "CSS Conditional Rules Module Level 3 (@supports)",
      publisher: "W3C",
      url: "https://www.w3.org/TR/css-conditional-3/",
    },
  ],
  voices: [
    {
      title: "Web Speech API",
      publisher: "W3C Audio Community Group",
      url: "https://webaudio.github.io/web-speech-api/",
    },
  ],
  blocker: [
    {
      title: "CSS Object Model (getComputedStyle)",
      publisher: "W3C",
      url: "https://www.w3.org/TR/cssom-1/",
    },
    { title: "DOM Living Standard", publisher: "WHATWG", url: "https://dom.spec.whatwg.org/" },
  ],
  codecs: [
    {
      title: "HTML Living Standard: Media elements (canPlayType)",
      publisher: "WHATWG",
      url: "https://html.spec.whatwg.org/multipage/media.html",
    },
    {
      title: "MediaStream Recording (isTypeSupported)",
      publisher: "W3C",
      url: "https://www.w3.org/TR/mediastream-recording/",
    },
    WEBRTC,
  ],
  wasm: [
    {
      title: "WebAssembly Core Specification",
      publisher: "W3C",
      url: "https://webassembly.github.io/spec/core/",
    },
    {
      title: "WebAssembly JavaScript Interface (WebAssembly.validate)",
      publisher: "W3C",
      url: "https://webassembly.github.io/spec/js-api/",
    },
  ],
  mediaCapabilities: [
    {
      title: "Media Capabilities",
      publisher: "W3C",
      url: "https://www.w3.org/TR/media-capabilities/",
    },
    {
      title: "Encrypted Media Extensions",
      publisher: "W3C",
      url: "https://www.w3.org/TR/encrypted-media-2/",
    },
  ],
  timer: [
    { title: "High Resolution Time", publisher: "W3C", url: "https://www.w3.org/TR/hr-time-3/" },
  ],
  systemColors: [
    {
      title: "CSS Color Module Level 4 (system colors)",
      publisher: "W3C",
      url: "https://www.w3.org/TR/css-color-4/",
    },
    {
      title: "CSS Values and Units Module Level 4 (viewport units)",
      publisher: "W3C",
      url: "https://www.w3.org/TR/css-values-4/",
    },
  ],
  tampering: [ECMA_262, WEB_IDL],
  math: [ECMA_262],
  apis: [WEB_IDL],
  timezone: [
    {
      title: "ECMAScript Internationalization API (ECMA-402)",
      publisher: "Ecma TC39",
      url: "https://tc39.es/ecma402/",
    },
    { title: "Time Zone Database", publisher: "IANA", url: "https://www.iana.org/time-zones" },
  ],
  languages: [
    HTML_SYSTEM_STATE,
    {
      title: "RFC 5646 (BCP 47): Tags for Identifying Languages",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/rfc/rfc5646",
    },
  ],
  keyboard: [
    { title: "Keyboard Map", publisher: "W3C WICG", url: "https://wicg.github.io/keyboard-map/" },
    {
      title: "UI Events KeyboardEvent code Values",
      publisher: "W3C",
      url: "https://www.w3.org/TR/uievents-code/",
    },
  ],
  display: [
    {
      title: "Media Queries Level 5",
      publisher: "W3C",
      url: "https://www.w3.org/TR/mediaqueries-5/",
    },
    MEDIA_QUERIES_4,
  ],
  privacy: [
    { title: "Global Privacy Control", publisher: "W3C", url: "https://w3c.github.io/gpc/" },
    {
      title: "Tracking Preference Expression (DNT)",
      publisher: "W3C",
      url: "https://www.w3.org/TR/tracking-dnt/",
    },
  ],
  storage: [
    {
      title: "Storage Living Standard",
      publisher: "WHATWG",
      url: "https://storage.spec.whatwg.org/",
    },
    {
      title: "HTML Living Standard: Web storage",
      publisher: "WHATWG",
      url: "https://html.spec.whatwg.org/multipage/webstorage.html",
    },
    { title: "Indexed Database API", publisher: "W3C", url: "https://www.w3.org/TR/IndexedDB/" },
  ],
  permissions: [
    { title: "Permissions", publisher: "W3C", url: "https://www.w3.org/TR/permissions/" },
  ],
  network: [
    {
      title: "Network Information API",
      publisher: "W3C WICG",
      url: "https://wicg.github.io/netinfo/",
    },
  ],
};
