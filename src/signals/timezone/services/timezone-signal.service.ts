import type { SignalReading } from "@/signals/types/signal.types";

/** The browser globals the time zone signal reads. */
export interface TimezoneSource {
  /** The `Intl` object; its resolved defaults reveal zone, locale, calendar and numbering. */
  Intl?: Pick<typeof Intl, "DateTimeFormat" | "NumberFormat">;
}

/** Minutes to `±HH:MM`; `offsetMinutes` is east of UTC (positive in Europe). */
function formatOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? "-" : "+";
  const absolute = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absolute / 60)).padStart(2, "0");
  const minutes = String(absolute % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

/**
 * Reads the time zone the device is set to, its current UTC offset, and the formatting defaults that
 * come with the system locale (locale, calendar, numbering system). The card shows e.g.
 * "Europe/Berlin (UTC+01:00)". `unsupported` without `Intl`.
 *
 * @param now The moment the offset is computed for; defaults to the current time.
 * @example
 * await collectTimezone();
 */
export async function collectTimezone(
  source: TimezoneSource = globalThis as unknown as TimezoneSource,
  now: Date = new Date(),
): Promise<SignalReading> {
  if (!source.Intl) return { status: "unsupported" };
  const options = new source.Intl.DateTimeFormat().resolvedOptions();
  const offset = -now.getTimezoneOffset();
  const zone = options.timeZone ?? "?";

  return {
    status: "ok",
    value: {
      timeZone: options.timeZone ?? null,
      offsetMinutes: offset,
      locale: options.locale,
      calendar: options.calendar,
      numberingSystem: options.numberingSystem,
      numberLocale: new source.Intl.NumberFormat().resolvedOptions().locale,
    },
    summary: { key: "timezone", params: { zone, offset: formatOffset(offset) } },
  };
}
