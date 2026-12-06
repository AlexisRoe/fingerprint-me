import { MAX_SHOWN_TEXT_LENGTH } from "@/checks/constants/checks.constants";

/**
 * Request data (a header value) cut to a length that fits a sentence, with an ellipsis when cut.
 * Shown as text only, never as markup.
 *
 * @example
 * shortenText("de-DE,de;q=0.9,en;q=0.8"); // unchanged
 */
export function shortenText(text: string): string {
  return text.length > MAX_SHOWN_TEXT_LENGTH
    ? `${text.slice(0, MAX_SHOWN_TEXT_LENGTH - 1)}…`
    : text;
}

/**
 * Minutes east of UTC as `+HH:MM` / `-HH:MM`.
 *
 * @example
 * formatUtcOffset(60); // "+01:00"
 */
export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? "-" : "+";
  const absolute = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, "0");
  const minutes = String(absolute % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

/**
 * The UTC offset of an IANA time zone at a moment, in minutes east of UTC; `null` for an unknown
 * zone name.
 *
 * @example
 * zoneOffsetMinutes("Europe/Berlin", new Date("2026-12-06T12:00:00Z")); // 60
 */
export function zoneOffsetMinutes(zone: string, at: Date): number | null {
  try {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" })
      .formatToParts(at)
      .find((part) => part.type === "timeZoneName")?.value;
    const match = /^GMT(?:([+-])(\d{2}):(\d{2}))?$/.exec(name ?? "");
    if (!match) return null;
    const [, sign, hours = "0", minutes = "0"] = match;
    const offset = Number(hours) * 60 + Number(minutes);
    return sign === "-" ? -offset : offset;
  } catch {
    return null;
  }
}
