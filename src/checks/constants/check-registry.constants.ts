import {
  checkAcceptLanguage,
  checkAutomation,
  checkClientHints,
  checkPrivateMode,
  checkTampering,
  checkUserAgent,
} from "@/checks/services/browser-checks.service";
import { checkGpuTiming } from "@/checks/services/gpu-checks.service";
import {
  checkCountryLanguage,
  checkHostingNetwork,
  checkRttGap,
  checkTimezone,
  checkWebRtcLeak,
} from "@/checks/services/network-checks.service";
import type { CheckDefinition } from "@/checks/types/check.types";

/**
 * Every consistency check, in the order the page lists them: the network checks anti-fraud systems
 * use to spot VPNs and proxies first, then spoofing and automation (with the opt-in GPU timing test), then the soft hints. Follows
 * Part 3 of `concept/CONCEPT.md`.
 */
export const CHECK_DEFINITIONS: readonly CheckDefinition[] = [
  { id: "webrtcLeak", run: checkWebRtcLeak },
  { id: "timezone", run: checkTimezone },
  { id: "hostingNetwork", run: checkHostingNetwork },
  { id: "rttGap", run: checkRttGap },
  { id: "acceptLanguage", run: checkAcceptLanguage },
  { id: "userAgent", run: checkUserAgent },
  { id: "clientHints", run: checkClientHints },
  { id: "automation", run: checkAutomation },
  { id: "tampering", run: checkTampering },
  { id: "gpuTiming", run: checkGpuTiming },
  { id: "countryLanguage", run: checkCountryLanguage },
  { id: "privateMode", run: checkPrivateMode },
];
