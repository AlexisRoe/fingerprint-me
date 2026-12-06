import { useTranslation } from "react-i18next";
import { UNDER_THE_HOOD_TOPICS } from "@/technical/constants/under-the-hood.constants";
import type { UnderTheHoodItem } from "@/technical/types/technical.types";

/** What {@link useUnderTheHood} returns. */
export interface UseUnderTheHoodReturn {
  /** The topics in reading order, translated. */
  items: readonly UnderTheHoodItem[];
}

/**
 * The "Under the hood" topics in the visitor's language, in reading order.
 *
 * @example
 * const { items } = useUnderTheHood();
 */
export function useUnderTheHood(): UseUnderTheHoodReturn {
  const { t } = useTranslation();

  return {
    items: UNDER_THE_HOOD_TOPICS.map((id) => ({
      id,
      title: t(`technical.underTheHood.items.${id}.title`),
      text: t(`technical.underTheHood.items.${id}.text`),
    })),
  };
}
