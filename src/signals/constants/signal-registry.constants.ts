import { collectApis } from "@/signals/apis/services/apis-signal.service";
import { collectBattery } from "@/signals/battery/services/battery-signal.service";
import { collectBlocker } from "@/signals/blocker/services/blocker-signal.service";
import { collectCodecs } from "@/signals/codecs/services/codecs-signal.service";
import { collectCpu } from "@/signals/cpu/services/cpu-signal.service";
import { collectKeyboard } from "@/signals/keyboard/services/keyboard-signal.service";
import { collectLanguages } from "@/signals/languages/services/languages-signal.service";
import { collectMath } from "@/signals/math/services/math-signal.service";
import { collectMediaDevices } from "@/signals/media-devices/services/media-devices-signal.service";
import { collectNetwork } from "@/signals/network/services/network-signal.service";
import { collectPermissions } from "@/signals/permissions/services/permissions-signal.service";
import { collectPrivacy } from "@/signals/privacy/services/privacy-signal.service";
import { collectScreen } from "@/signals/screen/services/screen-signal.service";
import { collectStorage } from "@/signals/storage/services/storage-signal.service";
import { collectTimezone } from "@/signals/timezone/services/timezone-signal.service";
import { collectTouch } from "@/signals/touch/services/touch-signal.service";
import type { SignalDefinition } from "@/signals/types/signal.types";
import { collectVersion } from "@/signals/version/services/version-signal.service";
import { collectVoices } from "@/signals/voices/services/voices-signal.service";

/**
 * Every signal the page reads, with its ratings. `identifies` and `stability` follow the prototype's
 * ratings (new signals rated the same way); `entropyBits` are rough figures from the studies cited in
 * `concept/Browser Fingerprinting 2026 – Research & Concept.md`; `partOfId` follows the ✅/⚠️/❌
 * column of `concept/CONCEPT.md`. The order is the default reading order.
 */
export const SIGNAL_DEFINITIONS: readonly SignalDefinition[] = [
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
