import { describe, expect, it } from "vitest";
import { commitUrl, sourceFileUrl } from "@/shared/utils/repository-link.utils";

describe("commitUrl", () => {
  it("links a short build hash to its commit on GitHub", () => {
    expect(commitUrl("510f390")).toBe("https://github.com/AlexisRoe/fingerprint-me/commit/510f390");
  });

  it("accepts a full 40-character hash", () => {
    const hash = "a".repeat(40);
    expect(commitUrl(hash)).toBe(`https://github.com/AlexisRoe/fingerprint-me/commit/${hash}`);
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

describe("sourceFileUrl", () => {
  it("pins a source link to the build's commit", () => {
    expect(sourceFileUrl("src/app/trusted-types.ts", "510f390")).toBe(
      "https://github.com/AlexisRoe/fingerprint-me/blob/510f390/src/app/trusted-types.ts",
    );
  });

  it("falls back to the main branch when the commit is unknown", () => {
    expect(sourceFileUrl("public/_headers", "unknown")).toBe(
      "https://github.com/AlexisRoe/fingerprint-me/blob/main/public/_headers",
    );
  });

  it.each([
    ["empty", ""],
    ["absolute", "/etc/passwd"],
    ["parent segment", "src/../../etc/passwd"],
    ["current segment", "./src/app/main.tsx"],
    ["backslash", "src\\app\\main.tsx"],
    ["url", "https://evil.example/x.ts"],
    ["query", "src/app/main.tsx?raw"],
    ["html", "<img src=x onerror=alert(1)>"],
    ["empty segment", "src//app.ts"],
  ])("rejects a path that is not a plain repository path (%s)", (_name, path) => {
    expect(() => sourceFileUrl(path, "510f390")).toThrow(RangeError);
  });
});
