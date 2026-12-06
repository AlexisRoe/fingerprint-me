/** An ISO 8601 calendar date, `YYYY-MM-DD`. */
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The day a "Further reading" link was added, written out in the visitor's language. The date is read
 * and written in UTC, so it shows the same calendar day in every time zone.
 *
 * @param isoDate The day as an ISO 8601 calendar date (`2026-12-06`).
 * @param locale A BCP 47 language tag, e.g. `de`.
 * @throws {RangeError} When `isoDate` is not a real calendar day in that format. The dates come from
 * constants that are tested, so this is a programming error.
 * @example
 * formatAddedOn("2026-12-06", "de"); // "6. Dezember 2026"
 */
export function formatAddedOn(isoDate: string, locale: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (
    !ISO_DATE_PATTERN.test(isoDate) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== isoDate
  ) {
    throw new RangeError(`Not an ISO calendar date: ${isoDate}`);
  }
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}
