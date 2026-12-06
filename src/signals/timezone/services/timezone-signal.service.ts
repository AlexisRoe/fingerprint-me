import type { SignalReading } from "@/signals/types/signal.types";
import { finiteOrNull } from "@/signals/utils/value-guards.utils";

/** The browser globals the time zone signal reads. */
export interface TimezoneSource {
  /** The `Intl` object; its resolved defaults reveal zone, locale, calendar and numbering. */
  Intl?: Pick<typeof Intl, "DateTimeFormat" | "NumberFormat">;
  /**
   * The `getTimezoneOffset` of the system zone at a date (minutes behind UTC, so -60 in Berlin in
   * winter); defaults to the browser's `Date`. Tests pass a fake zone.
   */
  offsetAt?: (date: Date) => number;
}

/** The browser's own UTC offset at a date, as `Date` reports it. */
const systemOffsetAt = (date: Date) => date.getTimezoneOffset();

/** Minutes east of UTC at `date`, or `null` when the reported offset is not a finite number. */
function eastOfUtc(offsetAt: (date: Date) => number, date: Date): number | null {
  const offset = finiteOrNull(offsetAt(date));
  return offset === null ? null : -offset || 0;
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
 * Reads the time zone the device is set to, its current UTC offset, its summer time signature (the
 * offsets on 1 January and 1 July, which tell zones with the same name or offset apart, and stay the
 * same all year), and the formatting defaults that come with the system locale (locale, calendar,
 * numbering system). The card shows e.g.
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
  const offsetAt = source.offsetAt ?? systemOffsetAt;
  const year = now.getFullYear();
  const january = eastOfUtc(offsetAt, new Date(year, 0, 1));
  const july = eastOfUtc(offsetAt, new Date(year, 6, 1));

  return {
    status: "ok",
    value: {
      timeZone: options.timeZone ?? null,
      offsetMinutes: offset,
      locale: options.locale,
      calendar: options.calendar,
      numberingSystem: options.numberingSystem,
      numberLocale: new source.Intl.NumberFormat().resolvedOptions().locale,
      januaryOffsetMinutes: january,
      julyOffsetMinutes: july,
      observesDst: january === null || july === null ? null : january !== july,
    },
    summary: { key: "timezone", params: { zone, offset: formatOffset(offset) } },
  };
}
