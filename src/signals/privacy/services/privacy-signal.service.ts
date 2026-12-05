import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the privacy signal reads. */
export interface PrivacySource {
  /** The browser's `navigator`. */
  navigator?: {
    /** `"1"` when Do Not Track is on; `null`, `"0"` or `"unspecified"` otherwise. */
    doNotTrack?: string | null;
    /** `true` when Global Privacy Control is on (Firefox, Brave, DuckDuckGo, extensions). */
    globalPrivacyControl?: boolean;
  };
  /** Old Internet Explorer and Edge put Do Not Track on `window`. */
  doNotTrack?: string | null;
}

/**
 * Reads the Do Not Track and Global Privacy Control settings. Ironically, turning them on makes a
 * browser rarer. `unsupported` without a navigator.
 *
 * @example
 * await collectPrivacy(); // summary "Do Not Track off · GPC on"
 */
export async function collectPrivacy(
  source: PrivacySource = globalThis as unknown as PrivacySource,
): Promise<SignalReading> {
  if (!source.navigator) return { status: "unsupported" };
  const doNotTrack = (source.navigator.doNotTrack ?? source.doNotTrack) === "1";
  const globalPrivacyControl = source.navigator.globalPrivacyControl === true;

  return {
    status: "ok",
    value: { doNotTrack, globalPrivacyControl },
    summary: {
      key: "privacy",
      params: {
        dnt: { token: doNotTrack ? "on" : "off" },
        gpc: { token: globalPrivacyControl ? "on" : "off" },
      },
    },
  };
}
