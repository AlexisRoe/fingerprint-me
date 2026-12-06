import { execFileSync } from "node:child_process";
import {
  SHORT_COMMIT_LENGTH,
  UNKNOWN_BUILD_VALUE,
} from "../../src/shared/constants/build-info.constants.ts";
import type { BuildInfo } from "../../src/shared/types/build-info.types.ts";

/** A full or abbreviated git commit hash (hex, 7 to 40 characters). */
const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/;

/** A semver version, pre-release and build metadata included. */
const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;

/**
 * Environment variables that name the commit being built, in order of preference: Cloudflare Workers
 * Builds (the production deploy), then GitHub Actions.
 * @see https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#environment-variables
 */
const COMMIT_VARIABLES = ["WORKERS_CI_COMMIT_SHA", "GITHUB_SHA"] as const;

/** What {@link resolveBuildInfo} reads; tests replace every part. */
export interface BuildInfoInputs {
  /** The build's environment variables (`process.env`). */
  environment: Readonly<Record<string, string | undefined>>;
  /** The text of `package.json`. */
  packageJson: string;
  /** When the build runs. */
  now: Date;
  /** The checked-out commit hash, or `null` without git (see {@link readGitCommit}). */
  readGitCommit: () => string | null;
}

/** The commit hash shortened, or `unknown` when the value is not a commit hash. */
function shortCommit(value: string | null | undefined): string | null {
  const commit = value?.trim().toLowerCase() ?? "";
  return COMMIT_PATTERN.test(commit) ? commit.slice(0, SHORT_COMMIT_LENGTH) : null;
}

/** The `version` field of `package.json` when it is valid semver, else `unknown`. */
function packageVersion(packageJson: string): string {
  try {
    const { version } = JSON.parse(packageJson) as { version?: unknown };
    return typeof version === "string" && VERSION_PATTERN.test(version)
      ? version
      : UNKNOWN_BUILD_VALUE;
  } catch {
    return UNKNOWN_BUILD_VALUE;
  }
}

/**
 * Which build this is, for the footer of the page: the `package.json` version, the commit and the
 * build time. The commit comes from the CI that builds (Workers Builds, then GitHub Actions) or else
 * from the local git checkout. Every value is validated, because environment variables and files are
 * untrusted: an invalid one becomes `unknown`, never an error, so a build never fails over it.
 *
 * @example
 * resolveBuildInfo({ environment: process.env, packageJson, now: new Date(), readGitCommit });
 * // { version: "0.17.0", commit: "510f390", builtAt: "2026-12-06T20:31:05.123Z" }
 */
export function resolveBuildInfo(inputs: BuildInfoInputs): BuildInfo {
  const fromEnvironment = COMMIT_VARIABLES.map((name) =>
    shortCommit(inputs.environment[name]),
  ).find((commit) => commit !== null);
  return {
    version: packageVersion(inputs.packageJson),
    commit: fromEnvironment ?? shortCommit(inputs.readGitCommit()) ?? UNKNOWN_BUILD_VALUE,
    builtAt: inputs.now.toISOString(),
  };
}

/**
 * The commit checked out in the working directory (`git rev-parse HEAD`), or `null` when git or the
 * repository is missing. Runs git directly with fixed arguments, without a shell.
 */
export function readGitCommit(): string | null {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
}
