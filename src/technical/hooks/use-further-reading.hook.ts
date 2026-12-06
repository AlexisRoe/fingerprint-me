import { useTranslation } from "react-i18next";
import { FURTHER_READING } from "@/technical/constants/further-reading.constants";
import { formatAddedOn } from "@/technical/services/added-on.service";
import type { FurtherReadingItem } from "@/technical/types/technical.types";

/** What {@link useFurtherReading} returns. */
export interface UseFurtherReadingReturn {
  /** The entries in their listed order, with translated descriptions and dates. */
  items: readonly FurtherReadingItem[];
}

/**
 * The "Further reading" entries in the visitor's language: each with its description and the day the
 * link was added, written out in that language.
 *
 * @example
 * const { items } = useFurtherReading();
 */
export function useFurtherReading(): UseFurtherReadingReturn {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language;

  return {
    items: FURTHER_READING.map((resource) => ({
      id: resource.id,
      title: resource.title,
      description: t(`technical.furtherReading.items.${resource.id}.description`),
      publisher: resource.publisher,
      url: resource.url,
      addedOnIso: resource.addedOn,
      addedOn: formatAddedOn(resource.addedOn, locale),
    })),
  };
}
