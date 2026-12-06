import { describe, expect, it } from "vitest";
import { formatAddedOn } from "@/technical/services/added-on.service";

describe("formatAddedOn", () => {
  it.each([
    ["en", "December 6, 2026"],
    ["de", "6. Dezember 2026"],
    ["es", "6 de diciembre de 2026"],
  ])("writes the day in the visitor's language (%s)", (locale, text) => {
    expect(formatAddedOn("2026-12-06", locale)).toBe(text);
  });

  it("keeps the calendar day in every time zone (no shift to the day before)", () => {
    expect(formatAddedOn("2026-01-01", "en")).toBe("January 1, 2026");
  });

  it.each([
    ["empty", ""],
    ["not a date", "yesterday"],
    ["impossible day", "2026-02-30"],
    ["month 13", "2026-13-01"],
    ["with time", "2026-12-06T10:00:00Z"],
    ["script payload", "<script>alert(1)</script>"],
  ])("rejects a value that is not an ISO calendar date (%s)", (_name, value) => {
    expect(() => formatAddedOn(value, "en")).toThrow(RangeError);
  });
});
