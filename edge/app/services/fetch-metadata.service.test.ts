import { isAllowedFetchSite } from "@edge/app/services/fetch-metadata.service";
import { describe, expect, it } from "vitest";

describe("isAllowedFetchSite", () => {
  it.each([
    ["the page's own requests", "same-origin"],
    ["requests the user started (address bar, bookmark)", "none"],
    ["clients that send no fetch metadata (curl, old browsers)", null],
  ])("allows %s", (_, value) => {
    expect(isAllowedFetchSite(value)).toBe(true);
  });

  it.each([
    ["another site", "cross-site"],
    ["a sibling subdomain", "same-site"],
    ["an empty value", ""],
    ["an unknown value", "garbage"],
    ["a differently cased value (browsers send lowercase)", "Same-Origin"],
    ["padded whitespace", " same-origin "],
    ["a list of values", "same-origin, none"],
    ["an injection payload", "<script>alert(1)</script>"],
  ])("refuses %s", (_, value) => {
    expect(isAllowedFetchSite(value)).toBe(false);
  });
});
