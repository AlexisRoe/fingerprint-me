import { BUILD_INFO } from "@/layout/constants/build-info.constants";
import { formatBuildDate } from "@/layout/services/build-info.service";
import { commitUrl } from "@/shared/utils/repository-link.utils";

/** What {@link useBuildInfo} returns: the running build, ready to show. */
export interface UseBuildInfoReturn {
  /** The app version, without a leading `v`, or `unknown`. */
  version: string;
  /** The short commit hash, or `unknown`. */
  commit: string;
  /** The commit's page on GitHub, or `null` when the commit is unknown or invalid. */
  commitUrl: string | null;
  /** The build time as `YYYY-MM-DD HH:mm UTC`, or `unknown`. */
  builtAt: string;
}

/**
 * Which build of the app is served, for the footer, so anyone can check what is actually deployed
 * and open the exact commit. The values never change while the page runs.
 *
 * @example
 * const { version, commit, commitUrl, builtAt } = useBuildInfo();
 */
export function useBuildInfo(): UseBuildInfoReturn {
  return {
    version: BUILD_INFO.version,
    commit: BUILD_INFO.commit,
    commitUrl: commitUrl(BUILD_INFO.commit),
    builtAt: formatBuildDate(BUILD_INFO.builtAt),
  };
}
