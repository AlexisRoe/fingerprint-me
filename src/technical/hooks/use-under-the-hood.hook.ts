import { useTranslation } from "react-i18next";
import { useBuildInfo } from "@/layout/hooks/use-build-info.hook";
import { sourceFileUrl } from "@/shared/utils/repository-link.utils";
import { UNDER_THE_HOOD_TOPICS } from "@/technical/constants/under-the-hood.constants";
import type { UnderTheHoodItem } from "@/technical/types/technical.types";

/** What {@link useUnderTheHood} returns. */
export interface UseUnderTheHoodReturn {
  /** The topics in reading order, translated, each with its source links. */
  items: readonly UnderTheHoodItem[];
}

/**
 * The "Under the hood" topics in the visitor's language, each linking the files that implement it on
 * GitHub at the running build's commit (or the main branch when the commit is unknown), so readers
 * see the code that actually runs.
 *
 * @example
 * const { items } = useUnderTheHood();
 */
export function useUnderTheHood(): UseUnderTheHoodReturn {
  const { t } = useTranslation();
  const { commit } = useBuildInfo();

  return {
    items: UNDER_THE_HOOD_TOPICS.map((topic) => ({
      id: topic.id,
      title: t(`technical.underTheHood.items.${topic.id}.title`),
      text: t(`technical.underTheHood.items.${topic.id}.text`),
      sources: topic.sourcePaths.map((path) => ({ path, url: sourceFileUrl(path, commit) })),
    })),
  };
}
