import type { CheckInput } from "@/checks/types/check.types";
import { INFO_GERMAN_HOME_LINE } from "@/server-info/fixtures/info.fixtures";
import type { InfoResponse } from "@/shared/types/api.types";
import type { JsonValue, SignalId, SignalResult } from "@/signals/types/signal.types";

/** A winter moment, so Europe/Berlin is UTC+01:00. */
export const CHECK_MOMENT = new Date("2026-12-06T12:00:00Z");

/** A user agent of Chrome 143 on macOS. */
export const CHROME_143_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

/** A signal result that was read with `value`. */
export function readResult(id: SignalId, value: JsonValue): SignalResult {
  return { id, hash: "0", reading: { status: "ok", value, summary: { key: "languages" } } };
}

/**
 * A check input of a consistent German home line: Chrome 143 on Deutsche Telekom in Berlin, with the
 * signals the checks read, all agreeing. Pass `results` or `serverInfo` changes to build a variant.
 */
export function checkInput(
  overrides: {
    results?: Partial<Record<SignalId, JsonValue>>;
    serverInfo?: (info: InfoResponse) => void;
  } = {},
): CheckInput {
  const serverInfo = structuredClone(INFO_GERMAN_HOME_LINE);
  serverInfo.ip.address = "2003:e1:5f2a:1200::1";
  serverInfo.location.timezone = "Europe/Berlin";
  serverInfo.location.country = "DE";
  serverInfo.network.isHostingAsn = false;
  serverInfo.clientHints.brands =
    '"Chromium";v="143", "Not A(Brand";v="24", "Google Chrome";v="143"';
  serverInfo.headers = [
    ["accept-language", "de-DE,de;q=0.9,en;q=0.8"],
    ["user-agent", CHROME_143_UA],
  ];
  overrides.serverInfo?.(serverInfo);
  const values: Partial<Record<SignalId, JsonValue>> = {
    webrtc: {
      publicAddresses: ["2003:e1:5f2a:1200:0:0:0:1"],
      localAddresses: [],
      mdnsHidden: true,
    },
    timezone: { timeZone: "Europe/Berlin", offsetMinutes: 60 },
    languages: ["de-DE", "de", "en"],
    version: { userAgent: CHROME_143_UA, webdriver: false },
    storage: { cookies: true, quotaGb: 10.7 },
    rtt: { rtt: 24, colo: "FRA", transport: "tcp", browserRtt: 31 },
    tampering: { patched: [], checked: 20, stackStyle: "v8", globalCount: 1000 },
    ...overrides.results,
  };
  const results = Object.entries(values).map(([id, value]) =>
    readResult(id as SignalId, value as JsonValue),
  );
  return { results, serverInfo, now: CHECK_MOMENT, gpuTiming: null };
}
