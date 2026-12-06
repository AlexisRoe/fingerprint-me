import {
  COMMIT_HASH_PATTERN,
  REPOSITORY_DEFAULT_BRANCH,
  REPOSITORY_PATH_PATTERN,
  REPOSITORY_URL,
} from "@/shared/constants/repository.constants";

/**
 * The GitHub page of a commit of this app, for the footer's build line.
 *
 * @param commit The build's commit hash (7 to 40 lowercase hex characters).
 * @returns The commit URL, or `null` for anything that is not a valid hash (e.g. `unknown`), so an
 * unknown build never links anywhere.
 * @example
 * commitUrl("510f390"); // "https://github.com/AlexisRoe/fingerprint-me/commit/510f390"
 * commitUrl("unknown"); // null
 */
export function commitUrl(commit: string): string | null {
  return COMMIT_HASH_PATTERN.test(commit) ? `${REPOSITORY_URL}/commit/${commit}` : null;
}

/**
 * The GitHub page of one file of this app, pinned to the build's commit so the code shown is the code
 * that runs; on the default branch when the commit is unknown.
 *
 * @param path The file's path from the repository root, e.g. `src/app/trusted-types.ts`.
 * @param commit The build's commit hash, or `unknown`.
 * @throws {RangeError} When `path` is not a plain relative repository path (absolute, `.`/`..`
 * segments, backslashes, queries, URLs). Paths come from constants, so this is a programming error.
 * @example
 * sourceFileUrl("public/_headers", "510f390");
 * // "https://github.com/AlexisRoe/fingerprint-me/blob/510f390/public/_headers"
 */
export function sourceFileUrl(path: string, commit: string): string {
  const segments = path.split("/");
  if (!REPOSITORY_PATH_PATTERN.test(path) || segments.some((s) => s === "." || s === "..")) {
    throw new RangeError(`Not a repository path: ${path}`);
  }
  const ref = COMMIT_HASH_PATTERN.test(commit) ? commit : REPOSITORY_DEFAULT_BRANCH;
  return `${REPOSITORY_URL}/blob/${ref}/${path}`;
}
