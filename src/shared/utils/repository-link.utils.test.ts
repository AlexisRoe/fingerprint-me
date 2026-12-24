import { describe, expect, it } from "vitest";
import { commitUrl } from "@/shared/utils/repository-link.utils";

describe("commitUrl", () => {
  it("links a short build hash to its commit on GitHub", () => {
    expect(commitUrl("510f390")).toBe(
      "https://github.com/AlexisRoe/minerva-fingerprint-me/commit/510f390",
    );
  });

  it("accepts a full 40-character hash", () => {
    const hash = "a".repeat(40);
    expect(commitUrl(hash)).toBe(
      `https://github.com/AlexisRoe/minerva-fingerprint-me/commit/${hash}`,
    );
  });

  it.each([
    ["unknown", "unknown"],
    ["empty", ""],
    ["too short", "abc123"],
    ["too long", "a".repeat(41)],
    ["uppercase", "510F390"],
    ["path traversal", "../../evil"],
    ["script payload", "<script>alert(1)</script>"],
    ["query injection", "510f390?x=1"],
  ])("gives no link for an invalid hash (%s)", (_name, hash) => {
    expect(commitUrl(hash)).toBeNull();
  });
});
