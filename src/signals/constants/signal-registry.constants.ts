import { collectApis } from "@/signals/apis/services/apis-signal.service";
import { collectAudio } from "@/signals/audio/services/audio-signal.service";
import { collectAudioDevice } from "@/signals/audio-device/services/audio-device-signal.service";
import { collectBattery } from "@/signals/battery/services/battery-signal.service";
import { collectBlocker } from "@/signals/blocker/services/blocker-signal.service";
import { collectCanvas } from "@/signals/canvas/services/canvas-signal.service";
import { collectCodecs } from "@/signals/codecs/services/codecs-signal.service";
import { collectCpu } from "@/signals/cpu/services/cpu-signal.service";
import { collectCssFeatures } from "@/signals/css-features/services/css-features-signal.service";
import { collectDisplay } from "@/signals/display/services/display-signal.service";
import { collectEmoji } from "@/signals/emoji/services/emoji-signal.service";
import { collectFonts } from "@/signals/fonts/services/fonts-signal.service";
import { collectIp } from "@/signals/ip/services/ip-signal.service";
import { collectKeyboard } from "@/signals/keyboard/services/keyboard-signal.service";
import { collectLanguages } from "@/signals/languages/services/languages-signal.service";
import { collectLocation } from "@/signals/location/services/location-signal.service";
import { collectMath } from "@/signals/math/services/math-signal.service";
import { collectMediaCapabilities } from "@/signals/media-capabilities/services/media-capabilities-signal.service";
import { collectMediaDevices } from "@/signals/media-devices/services/media-devices-signal.service";
import { collectNetwork } from "@/signals/network/services/network-signal.service";
import { collectPermissions } from "@/signals/permissions/services/permissions-signal.service";
import { collectPrivacy } from "@/signals/privacy/services/privacy-signal.service";
import { collectRtt } from "@/signals/rtt/services/rtt-signal.service";
import { collectScreen } from "@/signals/screen/services/screen-signal.service";
import { collectStorage } from "@/signals/storage/services/storage-signal.service";
import { collectSystemColors } from "@/signals/system-colors/services/system-colors-signal.service";
import { collectTampering } from "@/signals/tampering/services/tampering-signal.service";
import { collectTimer } from "@/signals/timer/services/timer-signal.service";
import { collectTimezone } from "@/signals/timezone/services/timezone-signal.service";
import { collectTls } from "@/signals/tls/services/tls-signal.service";
import { collectTouch } from "@/signals/touch/services/touch-signal.service";
import type { SignalDefinition } from "@/signals/types/signal.types";
import { collectVersion } from "@/signals/version/services/version-signal.service";
import { collectVoices } from "@/signals/voices/services/voices-signal.service";
import { collectWasm } from "@/signals/wasm/services/wasm-signal.service";
import { collectWebGl } from "@/signals/webgl/services/webgl-signal.service";
import { collectWebGlRender } from "@/signals/webgl-render/services/webgl-render-signal.service";
import { collectWebGpu } from "@/signals/webgpu/services/webgpu-signal.service";
import { collectWebRtc } from "@/signals/webrtc/services/webrtc-signal.service";
import { collectWindow } from "@/signals/window/services/window-signal.service";

/**
 * Every signal the page reads, with its ratings. `identifies` and `stability` follow the prototype's
 * ratings (new signals rated the same way); `entropyBits` are rough figures from the studies cited in
 * `concept/Browser Fingerprinting 2026 – Research & Concept.md`; `partOfId` follows the ✅/⚠️/❌
 * column of `concept/CONCEPT.md`; server signals stay out of the ID, which describes the browser,
 * not the network. The order is the default reading order.
 */
export const SIGNAL_DEFINITIONS: readonly SignalDefinition[] = [
  {
    id: "canvas",
    category: "graphics",
    source: "script",
    identifies: 5,
    stability: 4,
    entropyBits: 9,
    partOfId: true,
    collect: () => collectCanvas(),
  },
  {
    id: "webgl",
    category: "graphics",
    source: "script",
    identifies: 4,
    stability: 5,
    entropyBits: 6,
    partOfId: true,
    keywords: "gpu graphics grafik gráfica",
    runLast: true,
    collect: () => collectWebGl(),
  },
  {
    id: "webglRender",
    category: "graphics",
    source: "script",
    identifies: 4,
    stability: 4,
    entropyBits: 5,
    partOfId: true,
    keywords: "gpu 3d webgl render",
    runLast: true,
    collect: () => collectWebGlRender(),
  },
  {
    id: "webgpu",
    category: "graphics",
    source: "script",
    identifies: 3,
    stability: 5,
    entropyBits: 5,
    partOfId: true,
    keywords: "gpu",
    runLast: true,
    collect: () => collectWebGpu(),
  },
  {
    id: "audio",
    category: "graphics",
    source: "script",
    identifies: 3,
    stability: 5,
    entropyBits: 6,
    partOfId: true,
    collect: () => collectAudio(),
  },
  {
    id: "audioDevice",
    category: "device",
    source: "script",
    identifies: 1,
    stability: 2,
    entropyBits: 1,
    // Out of the ID: plugging in headphones or a Bluetooth speaker changes it.
    partOfId: false,
    keywords: "audio speaker headphones bluetooth lautsprecher altavoz",
    collect: () => collectAudioDevice(),
  },
  {
    id: "emoji",
    category: "graphics",
    source: "script",
    identifies: 2,
    stability: 4,
    entropyBits: 2,
    partOfId: true,
    collect: () => collectEmoji(),
  },
  {
    id: "fonts",
    category: "browser",
    source: "script",
    identifies: 5,
    stability: 4,
    entropyBits: 7,
    partOfId: true,
    keywords: "font schrift fuente",
    collect: () => collectFonts(),
  },
  {
    id: "ip",
    category: "network",
    source: "server",
    identifies: 4,
    stability: 2,
    entropyBits: 8,
    partOfId: false,
    keywords: "ip vpn",
    collect: (context) => collectIp(context),
  },
  {
    id: "location",
    category: "place",
    source: "server",
    identifies: 2,
    stability: 3,
    entropyBits: 3,
    partOfId: false,
    keywords: "location ort ubicación city stadt ciudad",
    collect: (context) => collectLocation(context),
  },
  {
    id: "tls",
    category: "network",
    source: "server",
    identifies: 2,
    stability: 4,
    entropyBits: 2,
    partOfId: false,
    collect: (context) => collectTls(context),
  },
  {
    id: "rtt",
    category: "network",
    source: "server",
    identifies: 1,
    stability: 1,
    entropyBits: 0,
    partOfId: false,
    collect: (context) => collectRtt(context),
  },
  {
    id: "webrtc",
    category: "network",
    source: "script",
    identifies: 2,
    stability: 2,
    entropyBits: 1,
    partOfId: false,
    keywords: "vpn stun ip",
    collect: () => collectWebRtc(),
  },
  {
    id: "screen",
    category: "device",
    source: "script",
    identifies: 3,
    stability: 4,
    entropyBits: 4.5,
    partOfId: true,
    collect: () => collectScreen(),
  },
  {
    id: "window",
    category: "device",
    source: "script",
    identifies: 1,
    stability: 1,
    entropyBits: 1,
    // Out of the ID: moving or resizing the window changes it.
    partOfId: false,
    keywords: "window fenster ventana orientation",
    collect: () => collectWindow(),
  },
  {
    id: "cpu",
    category: "device",
    source: "script",
    identifies: 2,
    stability: 5,
    entropyBits: 2,
    partOfId: true,
    collect: () => collectCpu(),
  },
  {
    id: "touch",
    category: "device",
    source: "script",
    identifies: 1,
    stability: 5,
    entropyBits: 1,
    partOfId: true,
    collect: () => collectTouch(),
  },
  {
    id: "mediaDevices",
    category: "device",
    source: "script",
    identifies: 2,
    stability: 3,
    entropyBits: 1.5,
    partOfId: true,
    collect: () => collectMediaDevices(),
  },
  {
    id: "battery",
    category: "device",
    source: "script",
    identifies: 1,
    stability: 0,
    entropyBits: 0,
    partOfId: false,
    collect: () => collectBattery(),
  },
  {
    id: "version",
    category: "browser",
    source: "script",
    identifies: 3,
    stability: 1,
    entropyBits: 4,
    partOfId: true,
    collect: () => collectVersion(),
  },
  {
    id: "cssFeatures",
    category: "browser",
    source: "css",
    identifies: 3,
    stability: 1,
    entropyBits: 3,
    partOfId: true,
    keywords: "css supports",
    collect: (context) => collectCssFeatures(context),
  },
  {
    id: "voices",
    category: "browser",
    source: "script",
    identifies: 4,
    stability: 4,
    entropyBits: 6,
    partOfId: true,
    collect: () => collectVoices(),
  },
  {
    id: "blocker",
    category: "browser",
    source: "script",
    identifies: 2,
    stability: 3,
    entropyBits: 1,
    partOfId: true,
    collect: () => collectBlocker(),
  },
  {
    id: "codecs",
    category: "browser",
    source: "script",
    identifies: 2,
    stability: 4,
    entropyBits: 2,
    partOfId: true,
    collect: () => collectCodecs(),
  },
  {
    id: "wasm",
    category: "browser",
    source: "script",
    identifies: 2,
    stability: 4,
    entropyBits: 1.5,
    partOfId: true,
    keywords: "webassembly wasm simd engine",
    collect: () => collectWasm(),
  },
  {
    id: "mediaCapabilities",
    category: "browser",
    source: "script",
    identifies: 2,
    stability: 3,
    entropyBits: 2,
    // Out of the ID: each answer has a time limit, so a busy page can change the result.
    partOfId: false,
    keywords: "drm widevine fairplay playready video hardware",
    collect: () => collectMediaCapabilities(),
  },
  {
    id: "timer",
    category: "browser",
    source: "script",
    identifies: 1,
    stability: 3,
    entropyBits: 1,
    // Out of the ID: the measured step varies with the timer's jitter.
    partOfId: false,
    keywords: "performance clock spectre timer uhr reloj",
    collect: () => collectTimer(),
  },
  {
    id: "systemColors",
    category: "settings",
    source: "script",
    identifies: 2,
    stability: 3,
    entropyBits: 1.5,
    // Out of the ID: switching to dark mode changes the colours.
    partOfId: false,
    keywords: "accent colour color farbe theme css",
    collect: () => collectSystemColors(),
  },
  {
    id: "tampering",
    category: "browser",
    source: "script",
    identifies: 2,
    stability: 4,
    entropyBits: 1,
    // Out of the ID: it describes extensions and spoofing, not the browser itself.
    partOfId: false,
    keywords: "spoofing extension lie proxy bot tamper",
    collect: () => collectTampering(),
  },
  {
    id: "math",
    category: "browser",
    source: "script",
    identifies: 1,
    stability: 5,
    entropyBits: 1,
    partOfId: true,
    collect: () => collectMath(),
  },
  {
    id: "apis",
    category: "browser",
    source: "script",
    identifies: 2,
    stability: 2,
    entropyBits: 2,
    partOfId: true,
    collect: () => collectApis(),
  },
  {
    id: "timezone",
    category: "place",
    source: "script",
    identifies: 3,
    stability: 4,
    entropyBits: 3,
    partOfId: true,
    keywords: "time zeit hora",
    collect: () => collectTimezone(),
  },
  {
    id: "languages",
    category: "place",
    source: "script",
    identifies: 3,
    stability: 4,
    entropyBits: 4,
    partOfId: true,
    collect: () => collectLanguages(),
  },
  {
    id: "keyboard",
    category: "place",
    source: "script",
    identifies: 2,
    stability: 5,
    entropyBits: 2,
    partOfId: true,
    collect: () => collectKeyboard(),
  },
  {
    id: "display",
    category: "settings",
    source: "css",
    identifies: 2,
    stability: 3,
    entropyBits: 2,
    // Out of the ID: an automatic light/dark switch at sunset would change it.
    partOfId: false,
    keywords: "dark mode dunkel oscuro css",
    collect: (context) => collectDisplay(context),
  },
  {
    id: "privacy",
    category: "settings",
    source: "script",
    identifies: 1,
    stability: 3,
    entropyBits: 1,
    partOfId: true,
    collect: () => collectPrivacy(),
  },
  {
    id: "storage",
    category: "settings",
    source: "script",
    identifies: 1,
    stability: 4,
    entropyBits: 1,
    partOfId: false,
    collect: () => collectStorage(),
  },
  {
    id: "permissions",
    category: "settings",
    source: "script",
    identifies: 1,
    stability: 3,
    entropyBits: 1.5,
    partOfId: true,
    collect: () => collectPermissions(),
  },
  {
    id: "network",
    category: "network",
    source: "script",
    identifies: 1,
    stability: 0,
    entropyBits: 0,
    partOfId: false,
    collect: () => collectNetwork(),
  },
];
