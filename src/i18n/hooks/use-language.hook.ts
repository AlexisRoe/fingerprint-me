import { type LanguageOption, useLanguage as useLibraryLanguage } from 'minerva-ui-lib/hooks/use-language'
import { useCallback } from 'react'
import { isLanguage } from '@/i18n/services/language-detection.service'
import { useSettings } from '@/settings/hooks/use-settings.hook'

/** What {@link useLanguage} returns. */
export interface UseLanguageReturn {
  /** The code of the language the interface is shown in right now. */
  language: string
  /** Every supported language with its native name, in switcher order. */
  options: readonly LanguageOption[]
  /** Shows the interface in another language at once and remembers the choice on this device. Ignores an unknown code. */
  setLanguage: (code: string) => void
}

/**
 * The interface language and the way to change it, for any component under the app's providers. The library's hook
 * switches, and this one remembers the choice. `<html lang>` follows by itself.
 *
 * @example
 * const { language, options, setLanguage } = useLanguage();
 * setLanguage("de");
 */
export function useLanguage(): UseLanguageReturn {
  const { language, options, setLanguage: show } = useLibraryLanguage()
  const { setSetting } = useSettings()

  const setLanguage = useCallback(
    (code: string) => {
      if (!isLanguage(code)) return
      setSetting('language', code)
      void show(code)
    },
    [show, setSetting],
  )

  return { language, options, setLanguage }
}
