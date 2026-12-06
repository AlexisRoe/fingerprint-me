import { describe, expect, it } from "vitest";
import { formatUtcOffset, shortenText, zoneOffsetMinutes } from "@/checks/utils/check-text.utils";

const WINTER = new Date("2026-12-06T12:00:00Z");
const SUMMER = new Date("2026-07-01T12:00:00Z");

describe("shortenText", () => {
  it("keeps short text", () => {
    expect(shortenText("de-DE,de;q=0.9")).toBe("de-DE,de;q=0.9");
  });

  it("cuts text longer than 80 characters with an ellipsis", () => {
    const shortened = shortenText("x".repeat(500));

    expect(shortened).toHaveLength(80);
    expect(shortened.endsWith("…")).toBe(true);
  });

  it("keeps exactly 80 characters", () => {
    expect(shortenText("y".repeat(80))).toBe("y".repeat(80));
  });
});

describe("formatUtcOffset", () => {
  it.each([
    [0, "+00:00"],
    [60, "+01:00"],
    [-300, "-05:00"],
    [330, "+05:30"],
    [-570, "-09:30"],
  ])("formats %i minutes as %s", (minutes, expected) => {
    expect(formatUtcOffset(minutes)).toBe(expected);
  });
});

describe("zoneOffsetMinutes", () => {
  it.each([
    ["Europe/Berlin", WINTER, 60],
    ["Europe/Berlin", SUMMER, 120],
    ["America/New_York", WINTER, -300],
    ["Asia/Kolkata", WINTER, 330],
    ["UTC", WINTER, 0],
  ])("knows the offset of %s", (zone, at, expected) => {
    expect(zoneOffsetMinutes(zone, at)).toBe(expected);
  });

  it.each(["Mars/Olympus", "", "../../etc", "<script>"])("is null for %j", (zone) => {
    expect(zoneOffsetMinutes(zone, WINTER)).toBeNull();
  });
});
