import { describe, expect, it } from "vitest";
import { resolveBuildInfo } from "./build-info.ts";

const NOW = new Date("2026-12-06T20:31:05.123Z");
const SHA = "510f390a1b2c3d4e5f60718293a4b5c6d7e8f901";

/** Inputs of a build, with only `overrides` changed. */
function inputs(overrides: Partial<Parameters<typeof resolveBuildInfo>[0]> = {}) {
  return {
    environment: {},
    packageJson: JSON.stringify({ version: "0.17.0" }),
    now: NOW,
    readGitCommit: () => SHA,
    ...overrides,
  };
}

describe("resolveBuildInfo", () => {
  it("records the package version, the short commit and the build time", () => {
    expect(resolveBuildInfo(inputs())).toEqual({
      version: "0.17.0",
      commit: "510f390",
      builtAt: "2026-12-06T20:31:05.123Z",
    });
  });

  it("prefers the commit Cloudflare Workers Builds is deploying", () => {
    const info = resolveBuildInfo(
      inputs({
        environment: { WORKERS_CI_COMMIT_SHA: "abcdef0123456789", GITHUB_SHA: "1234567890" },
      }),
    );

    expect(info.commit).toBe("abcdef0");
  });

  it("uses the GitHub Actions commit when not built by Workers Builds", () => {
    expect(
      resolveBuildInfo(inputs({ environment: { GITHUB_SHA: SHA.toUpperCase() } })).commit,
    ).toBe("510f390");
  });

  it("falls back to the local git checkout", () => {
    expect(resolveBuildInfo(inputs({ readGitCommit: () => `${SHA}\n` })).commit).toBe("510f390");
  });

  it("says unknown when there is no git and no CI commit", () => {
    expect(resolveBuildInfo(inputs({ readGitCommit: () => null })).commit).toBe("unknown");
  });

  it.each([
    ["an empty value", ""],
    ["too short a hash", "abc12"],
    ["non-hex characters", "zzzzzzzz"],
    ["an HTML payload", "<img src=x onerror=alert(1)>"],
    ["a shell payload", "abcdef0; rm -rf /"],
    ["an oversized value", "a".repeat(41)],
  ])("rejects %s as the commit and says unknown", (_, value) => {
    const info = resolveBuildInfo(
      inputs({ environment: { WORKERS_CI_COMMIT_SHA: value }, readGitCommit: () => value }),
    );

    expect(info.commit).toBe("unknown");
  });

  it.each([
    ["malformed JSON", "{"],
    ["no version", "{}"],
    ["a non-string version", JSON.stringify({ version: 17 })],
    ["a non-semver version", JSON.stringify({ version: "<script>" })],
  ])("says unknown for the version when package.json has %s", (_, packageJson) => {
    expect(resolveBuildInfo(inputs({ packageJson })).version).toBe("unknown");
  });

  it("accepts pre-release versions", () => {
    const packageJson = JSON.stringify({ version: "1.0.0-rc.1" });

    expect(resolveBuildInfo(inputs({ packageJson })).version).toBe("1.0.0-rc.1");
  });
});
