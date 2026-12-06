import { describe, expect, it } from "vitest";
import { formatBuildDate } from "@/layout/services/build-info.service";

describe("formatBuildDate", () => {
  it("shows the build time to the minute in UTC, the same for every visitor", () => {
    expect(formatBuildDate("2026-12-06T20:31:05.123Z")).toBe("2026-12-06 20:31 UTC");
  });

  it("pads single-digit months, days, hours and minutes", () => {
    expect(formatBuildDate("2027-01-02T03:04:00.000Z")).toBe("2027-01-02 03:04 UTC");
  });

  it.each([
    ["an empty value", ""],
    ["a date without a time", "2026-12-06"],
    ["garbage", "not a date"],
    ["an impossible date", "2026-13-45T99:99:00.000Z"],
    ["an HTML payload", "<script>alert(1)</script>"],
  ])("says unknown for %s", (_, value) => {
    expect(formatBuildDate(value)).toBe("unknown");
  });
});
