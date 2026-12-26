import type { SUPPORTED_LANGUAGES } from '@/i18n/constants/languages.constants'

/** A language the interface is translated into, as a lowercase ISO 639-1 code, e.g. `"de"`. */
export type Language = (typeof SUPPORTED_LANGUAGES)[number]
