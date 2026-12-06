import { BUILD_INFO } from "@/layout/constants/build-info.constants";
import { formatBuildDate } from "@/layout/services/build-info.service";

/** What {@link useBuildInfo} returns: the running build, ready to show. */
export interface UseBuildInfoReturn {
  /** The app version, without a leading `v`, or `unknown`. */
  version: string;
  /** The short commit hash, or `unknown`. */
  commit: string;
  /** The build time as `YYYY-MM-DD HH:mm UTC`, or `unknown`. */
  builtAt: string;
}

/**
 * Which build of the app is served, for the footer, so anyone can check what is actually deployed.
 * The values never change while the page runs.
 *
 * @example
 * const { version, commit, builtAt } = useBuildInfo();
 */
export function useBuildInfo(): UseBuildInfoReturn {
  return {
    version: BUILD_INFO.version,
    commit: BUILD_INFO.commit,
    builtAt: formatBuildDate(BUILD_INFO.builtAt),
  };
}
