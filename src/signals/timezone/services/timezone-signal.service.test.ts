import { describe, expect, it } from "vitest";
import { collectTimezone } from "@/signals/timezone/services/timezone-signal.service";

/** A date whose `getTimezoneOffset` returns `minutesBehindUtc`, like the browser's Date. */
const dateWithOffset = (minutesBehindUtc: number) =>
  Object.assign(new Date(0), { getTimezoneOffset: () => minutesBehindUtc });

/** An Intl whose resolved defaults are `options`. */
const intl = (options: Partial<Intl.ResolvedDateTimeFormatOptions>) =>
  ({
    DateTimeFormat: class {
      resolvedOptions() {
        return { locale: "de-DE", calendar: "gregory", numberingSystem: "latn", ...options };
      }
    },
    NumberFormat: class {
      resolvedOptions() {
        return { locale: "de-DE" };
      }
    },
  }) as unknown as typeof Intl;

/** Berlin's `getTimezoneOffset` per date: -120 in summer time (April to October), else -60. */
const berlinOffset = (date: Date) => (date.getMonth() >= 3 && date.getMonth() <= 9 ? -120 : -60);

describe("collectTimezone", () => {
  it("reads the zone, its offset and the locale defaults", async () => {
    const reading = await collectTimezone(
      { Intl: intl({ timeZone: "Europe/Berlin" }), offsetAt: berlinOffset },
      dateWithOffset(-60),
    );

    expect(reading).toEqual({
      status: "ok",
      value: {
        timeZone: "Europe/Berlin",
        offsetMinutes: 60,
        locale: "de-DE",
        calendar: "gregory",
        numberingSystem: "latn",
        numberLocale: "de-DE",
        januaryOffsetMinutes: 60,
        julyOffsetMinutes: 120,
        observesDst: true,
      },
      summary: { key: "timezone", params: { zone: "Europe/Berlin", offset: "+01:00" } },
    });
  });

  it.each([
    [0, "+00:00"],
    [300, "-05:00"],
    [-330, "+05:30"],
    [570, "-09:30"],
    [-840, "+14:00"],
  ])("formats a getTimezoneOffset of %i as UTC%s", async (minutes, offset) => {
    const reading = await collectTimezone(
      { Intl: intl({ timeZone: "X" }) },
      dateWithOffset(minutes),
    );

    expect(reading.status === "ok" && reading.summary.params?.offset).toBe(offset);
  });

  it("shows a question mark when the zone is unknown", async () => {
    const reading = await collectTimezone(
      { Intl: intl({ timeZone: undefined as unknown as string }) },
      dateWithOffset(0),
    );

    expect(reading.status === "ok" && reading.summary.params?.zone).toBe("?");
  });

  it.each([
    ["Berlin, summer time from March to October", berlinOffset, 60, 120, true],
    [
      "Sydney, summer time from October to April",
      (date: Date) => (date.getMonth() < 3 ? -660 : -600),
      660,
      600,
      true,
    ],
    ["Tokyo, no summer time", () => -540, 540, 540, false],
    ["UTC", () => 0, 0, 0, false],
  ])("records the summer time signature of %s", async (_, offsetAt, january, july, dst) => {
    const reading = await collectTimezone(
      { Intl: intl({ timeZone: "X" }), offsetAt },
      new Date(2026, 11, 6),
    );

    expect(reading.status === "ok" && reading.value).toMatchObject({
      januaryOffsetMinutes: january,
      julyOffsetMinutes: july,
      observesDst: dst,
    });
  });

  it("asks for the offsets on 1 January and 1 July of the current year", async () => {
    const asked: string[] = [];
    await collectTimezone(
      {
        Intl: intl({ timeZone: "X" }),
        offsetAt: (date) => {
          asked.push(`${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`);
          return 0;
        },
      },
      new Date(2026, 11, 6),
    );

    expect(asked).toEqual(["2026-1-1", "2026-7-1"]);
  });

  it("stores an offset that is not a finite number as null", async () => {
    const reading = await collectTimezone(
      { Intl: intl({ timeZone: "X" }), offsetAt: () => Number.NaN },
      new Date(2026, 11, 6),
    );

    expect(reading.status === "ok" && reading.value).toMatchObject({
      januaryOffsetMinutes: null,
      julyOffsetMinutes: null,
      observesDst: null,
    });
  });

  it("is unsupported without Intl", async () => {
    await expect(collectTimezone({})).resolves.toEqual({ status: "unsupported" });
  });

  it("reads the real environment", async () => {
    expect((await collectTimezone()).status).toBe("ok");
  });
});
