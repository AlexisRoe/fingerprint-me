import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FORBIDDEN_NPMRC_KEYS,
  findPolicyViolations,
  isAllowedEntry,
  parseNpmrc,
  REVIEWED_INSTALL_SCRIPTS,
} from "./install-scripts-policy.ts";

/** Reads a file from the repository root. */
function readRootFile(name: string): string {
  return readFileSync(new URL(`../../${name}`, import.meta.url), "utf8");
}

const VALID_NPMRC = "save-exact=true\nstrict-allow-scripts=true\n";
const VALID_PACKAGE = JSON.stringify({ allowScripts: { ...REVIEWED_INSTALL_SCRIPTS } });

describe("the repository's install-script policy", () => {
  it("denies the reviewed install scripts and fails the install on unreviewed ones", () => {
    expect(findPolicyViolations(readRootFile(".npmrc"), readRootFile("package.json"))).toEqual([]);
  });

  it("denies the install scripts of esbuild, fsevents and workerd", () => {
    expect(REVIEWED_INSTALL_SCRIPTS).toEqual({ esbuild: false, fsevents: false, workerd: false });
  });
});

describe("the repository's release-age cooldown (ADR 0012)", () => {
  const npmrc = readRootFile(".npmrc");

  it("waits 7 days before a published version is installed", () => {
    expect(parseNpmrc(npmrc).get("min-release-age")).toBe("7");
  });

  it("exempts only minerva-ui-lib, by its exact name", () => {
    expect(npmrc.match(/^\s*min-release-age-exclude.*$/gm)).toEqual([
      "min-release-age-exclude=minerva-ui-lib",
    ]);
  });
});

describe("the repository's package sources (spec 0001, R3)", () => {
  const npmrc = readRootFile(".npmrc");

  it.each(["allow-git", "allow-remote"])(
    "sets %s=root exactly once, so no dependency can pull code from outside the registry",
    (key) => {
      expect(npmrc.match(new RegExp(`^\\s*${key}\\s*=.*$`, "gm"))).toEqual([`${key}=root`]);
    },
  );
});

describe("the repository's toolchain versions (spec 0001, R2)", () => {
  const { packageManager } = JSON.parse(readRootFile("package.json")) as {
    packageManager?: string;
  };

  it("names the npm version that ships with the Node.js in .nvmrc", () => {
    expect(packageManager).toBe("npm@11.21.3");
    expect(readRootFile(".nvmrc").trim()).toBe("26.15.1");
  });

  it("uses npm 11.17 or newer, which enforces the install-script policy", () => {
    const [, major, minor] = /^npm@(\d+)\.(\d+)\.\d+$/.exec(packageManager ?? "") ?? [];

    expect(Number(major) * 1000 + Number(minor)).toBeGreaterThanOrEqual(11_017);
  });

  it("names the same Node.js version in .nvmrc and .node-version", () => {
    expect(readRootFile(".node-version")).toBe(readRootFile(".nvmrc"));
  });
});

describe("findPolicyViolations", () => {
  it("accepts strict mode with exactly the reviewed decisions", () => {
    expect(findPolicyViolations(VALID_NPMRC, VALID_PACKAGE)).toEqual([]);
  });

  it.each([
    ["strict mode missing", "save-exact=true\n"],
    ["strict mode off", "strict-allow-scripts=false\n"],
    ["strict mode only in a comment", "# strict-allow-scripts=true\n"],
  ])("rejects %s", (_case, npmrc) => {
    expect(findPolicyViolations(npmrc, VALID_PACKAGE)).toEqual([
      ".npmrc must set strict-allow-scripts=true",
    ]);
  });

  it.each(FORBIDDEN_NPMRC_KEYS)("rejects %s in .npmrc", (key) => {
    expect(findPolicyViolations(`${VALID_NPMRC}${key}=true\n`, VALID_PACKAGE)).toEqual([
      `.npmrc must not set ${key}`,
    ]);
  });

  it.each([
    ["no allowScripts", "{}"],
    ["allowScripts as an array", JSON.stringify({ allowScripts: ["esbuild"] })],
    ["allowScripts as null", JSON.stringify({ allowScripts: null })],
    ["malformed JSON", "{ allowScripts: "],
    ["an empty file", ""],
  ])("rejects a package.json with %s", (_case, packageJson) => {
    expect(findPolicyViolations(VALID_NPMRC, packageJson)).toEqual([
      "package.json must have an allowScripts object",
    ]);
  });

  it("rejects a name-only approval", () => {
    const packageJson = JSON.stringify({ allowScripts: { esbuild: true } });
    expect(findPolicyViolations(VALID_NPMRC, packageJson, { esbuild: true })).toEqual([
      'allowScripts["esbuild"] approves more than one exact version',
    ]);
  });

  it("rejects a non-boolean decision", () => {
    const packageJson = JSON.stringify({ allowScripts: { esbuild: "yes" } });
    expect(findPolicyViolations(VALID_NPMRC, packageJson, { esbuild: false })).toEqual([
      'allowScripts["esbuild"] must be true or false',
    ]);
  });

  it("rejects a decision that was not reviewed", () => {
    const packageJson = JSON.stringify({
      allowScripts: { ...REVIEWED_INSTALL_SCRIPTS, "sharp@0.34.1": true },
    });
    expect(findPolicyViolations(VALID_NPMRC, packageJson)).toEqual([
      'allowScripts["sharp@0.34.1"] has no matching reviewed decision',
    ]);
  });

  it("rejects a decision that differs from the review", () => {
    const packageJson = JSON.stringify({ allowScripts: { "esbuild@0.28.2": true } });
    expect(findPolicyViolations(VALID_NPMRC, packageJson, { esbuild: false })).toEqual([
      'allowScripts["esbuild@0.28.2"] has no matching reviewed decision',
      'allowScripts is missing the decision for "esbuild"',
    ]);
  });

  it("accepts a reviewed, version-pinned approval", () => {
    const packageJson = JSON.stringify({ allowScripts: { "esbuild@0.28.2": true } });
    expect(findPolicyViolations(VALID_NPMRC, packageJson, { "esbuild@0.28.2": true })).toEqual([]);
  });
});

describe("isAllowedEntry", () => {
  it.each([
    ["a denial of every version", "telemetry-pkg", false],
    ["a denial of a range", "telemetry-pkg@*", false],
    ["an approval pinned to one version", "sharp@0.34.1", true],
    ["a scoped approval pinned to one version", "@scope/pkg@1.2.3", true],
    ["an approval pinned to a prerelease", "pkg@2.0.0-beta.1", true],
  ])("accepts %s", (_case, key, allowed) => {
    expect(isAllowedEntry(key, allowed)).toBe(true);
  });

  it.each([
    ["a name-only approval", "sharp"],
    ["an approval of a caret range", "sharp@^0.34.1"],
    ["an approval of every version", "sharp@*"],
    ["an approval of several versions", "sharp@1.0.0 || 2.0.0"],
    ["an approval of a partial version", "sharp@1"],
    ["an approval with a shell payload", "sharp@1.0.0; rm -rf /"],
    ["an approval with a path traversal", "../../evil@1.0.0"],
    ["an approval with a trailing newline", "sharp@1.0.0\n"],
    ["an empty key", ""],
  ])("rejects %s", (_case, key) => {
    expect(isAllowedEntry(key, true)).toBe(false);
  });
});

describe("parseNpmrc", () => {
  it("reads settings and skips comments and blank lines", () => {
    const settings = parseNpmrc(
      "# note\n\n; other\nsave-exact=true\r\n strict-allow-scripts = true \n",
    );
    expect([...settings]).toEqual([
      ["save-exact", "true"],
      ["strict-allow-scripts", "true"],
    ]);
  });

  it("keeps the last value of a key set twice", () => {
    expect(
      parseNpmrc("strict-allow-scripts=true\nstrict-allow-scripts=false").get(
        "strict-allow-scripts",
      ),
    ).toBe("false");
  });

  it("ignores lines without a value separator", () => {
    expect(parseNpmrc("strict-allow-scripts").size).toBe(0);
  });

  it("reads nothing from an empty file", () => {
    expect(parseNpmrc("").size).toBe(0);
  });
});
