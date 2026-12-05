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

describe("collectTimezone", () => {
  it("reads the zone, its offset and the locale defaults", async () => {
    const reading = await collectTimezone(
      { Intl: intl({ timeZone: "Europe/Berlin" }) },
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

  it("is unsupported without Intl", async () => {
    await expect(collectTimezone({})).resolves.toEqual({ status: "unsupported" });
  });

  it("reads the real environment", async () => {
    expect((await collectTimezone()).status).toBe("ok");
  });
});
