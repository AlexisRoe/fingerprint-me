/**
 * The install-script policy of ADR 0010 (docs/decisions/0010-dependency-install-scripts-policy.md),
 * as checks over the text of `.npmrc` and `package.json`: dependency install scripts never run unless
 * reviewed, an unreviewed one fails the install, and every approval is narrowed to the exact version
 * that was reviewed. `install-scripts-policy.test.ts` applies them to the repository's own files.
 * @see https://docs.npmjs.com/cli/commands/npm-install-scripts
 */

/**
 * The reviewed decision for every dependency that ships an install script, keyed like
 * `package.json#allowScripts`: `false` = denied, `true` = allowed (only with a pinned `name@x.y.z` key).
 * A new dependency with an install script is reviewed, then recorded here, in `allowScripts` (with
 * `npm install-scripts approve|deny`) and in ADR 0010.
 */
export const REVIEWED_INSTALL_SCRIPTS: Readonly<Record<string, boolean>> = {
  esbuild: false,
  fsevents: false,
  workerd: false,
};

/** `.npmrc` settings that would let unreviewed install scripts run or switch the policy off. */
export const FORBIDDEN_NPMRC_KEYS = [
  "dangerously-allow-all-scripts",
  "ignore-scripts",
  "allow-scripts",
] as const;

/** An `allowScripts` key pinned to one exact version, e.g. `sharp@0.34.1` or `@scope/pkg@1.2.3`. */
const PINNED_KEY = /^(?:@[a-z0-9._~-]+\/)?[a-z0-9._~-]+@\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/**
 * Whether an `allowScripts` entry follows the policy: a denial may name any version, an approval only one
 * exact, reviewed version (name-only keys, ranges and `||` lists would also approve unreviewed releases).
 *
 * @example
 * isAllowedEntry("telemetry-pkg", false); // true
 * isAllowedEntry("sharp@0.34.1", true); // true
 * isAllowedEntry("sharp", true); // false
 */
export function isAllowedEntry(key: string, allowed: boolean): boolean {
  return !allowed || PINNED_KEY.test(key);
}

/**
 * The `key=value` settings of an `.npmrc` text in file order; comment (`#`, `;`) and blank lines and
 * lines without `=` are skipped, keys and values trimmed. A key set twice keeps its last value, as in npm.
 *
 * @example
 * parseNpmrc("# note\nstrict-allow-scripts=true").get("strict-allow-scripts"); // "true"
 */
export function parseNpmrc(content: string): Map<string, string> {
  const settings = new Map<string, string>();
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === "" || trimmed.startsWith("#") || trimmed.startsWith(";")) continue;
    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;
    settings.set(trimmed.slice(0, separator).trim(), trimmed.slice(separator + 1).trim());
  }
  return settings;
}

/**
 * Every way the given `.npmrc` and `package.json` texts break the policy, as readable messages; an empty
 * list means they follow it. Never throws: an unparsable `package.json` is reported as a violation.
 *
 * @param reviewed The reviewed decisions `allowScripts` must equal; defaults to
 *   {@link REVIEWED_INSTALL_SCRIPTS}.
 * @example
 * findPolicyViolations(readFileSync(".npmrc", "utf8"), readFileSync("package.json", "utf8")); // []
 */
export function findPolicyViolations(
  npmrc: string,
  packageJson: string,
  reviewed: Readonly<Record<string, boolean>> = REVIEWED_INSTALL_SCRIPTS,
): string[] {
  const violations: string[] = [];
  const settings = parseNpmrc(npmrc);
  if (settings.get("strict-allow-scripts") !== "true") {
    violations.push(".npmrc must set strict-allow-scripts=true");
  }
  for (const key of FORBIDDEN_NPMRC_KEYS) {
    if (settings.has(key)) violations.push(`.npmrc must not set ${key}`);
  }

  const allowScripts = readAllowScripts(packageJson);
  if (allowScripts === null) {
    violations.push("package.json must have an allowScripts object");
    return violations;
  }
  for (const [key, allowed] of Object.entries(allowScripts)) {
    if (typeof allowed !== "boolean") {
      violations.push(`allowScripts["${key}"] must be true or false`);
    } else if (!isAllowedEntry(key, allowed)) {
      violations.push(`allowScripts["${key}"] approves more than one exact version`);
    } else if (reviewed[key] !== allowed) {
      violations.push(`allowScripts["${key}"] has no matching reviewed decision`);
    }
  }
  for (const key of Object.keys(reviewed)) {
    if (!(key in allowScripts))
      violations.push(`allowScripts is missing the decision for "${key}"`);
  }
  return violations;
}

/** The `allowScripts` object of a `package.json` text, or `null` when it is missing or unparsable. */
function readAllowScripts(packageJson: string): Record<string, unknown> | null {
  try {
    const { allowScripts } = JSON.parse(packageJson) as { allowScripts?: unknown };
    return typeof allowScripts === "object" && allowScripts !== null && !Array.isArray(allowScripts)
      ? (allowScripts as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
