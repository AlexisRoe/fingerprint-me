/**
 * The public GitHub repository of this app: the target of the footer's commit link and of the source
 * links in "Under the hood". Public by design; it holds no secrets.
 */
export const REPOSITORY_URL = "https://github.com/AlexisRoe/fingerprint-me";

/** Branch the source links fall back to when the build's commit is unknown. */
export const REPOSITORY_DEFAULT_BRANCH = "main";

/** A commit hash as the build records it: 7 to 40 lowercase hex characters, nothing else. */
export const COMMIT_HASH_PATTERN = /^[0-9a-f]{7,40}$/;

/**
 * A repository file path the source links accept: segments of letters, digits, `.`, `_` and `-`
 * separated by `/`, no leading slash. `..` segments are rejected separately.
 */
export const REPOSITORY_PATH_PATTERN = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;
