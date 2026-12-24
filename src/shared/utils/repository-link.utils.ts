import { COMMIT_HASH_PATTERN, REPOSITORY_URL } from "@/shared/constants/repository.constants";

/**
 * The GitHub page of a commit of this app, for the footer's build line.
 *
 * @param commit The build's commit hash (7 to 40 lowercase hex characters).
 * @returns The commit URL, or `null` for anything that is not a valid hash (e.g. `unknown`), so an
 * unknown build never links anywhere.
 * @example
 * commitUrl("510f390"); // "https://github.com/AlexisRoe/minerva-fingerprint-me/commit/510f390"
 * commitUrl("unknown"); // null
 */
export function commitUrl(commit: string): string | null {
  return COMMIT_HASH_PATTERN.test(commit) ? `${REPOSITORY_URL}/commit/${commit}` : null;
}
