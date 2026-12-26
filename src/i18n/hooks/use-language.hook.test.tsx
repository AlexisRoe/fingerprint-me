import { act, renderHook } from '@testing-library/react'
import { MinervaProviders } from 'minerva-ui-lib/app'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { useLanguage } from '@/i18n/hooks/use-language.hook'
import type { Language } from '@/i18n/types/language.types'
import { createI18n } from '@/i18n/utils/create-i18n.utils'
import { createSettingsStore } from '@/settings/store/settings.store'
import { SettingsStoreContext } from '@/settings/store/settings-store.context'

/** Renders the hook with the app's providers, starting in `language`. */
function renderLanguageHook(language: Language = 'en') {
  const i18n = createI18n(language)
  const settingsStore = createSettingsStore()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MinervaProviders i18n={i18n}>
      <SettingsStoreContext value={settingsStore}>{children}</SettingsStoreContext>
    </MinervaProviders>
  )
  return { ...renderHook(() => useLanguage(), { wrapper }), i18n, settingsStore }
}

describe('useLanguage', () => {
  it('reports the shown language and offers English, German and Spanish in that order', () => {
    const { result } = renderLanguageHook('de')

    expect(result.current.language).toBe('de')
    expect(result.current.options.map((option) => option.nativeName)).toEqual(['English', 'Deutsch', 'Español'])
  })

  it('switches the interface language at once and remembers the choice', () => {
    const { result, i18n, settingsStore } = renderLanguageHook('en')

    act(() => result.current.setLanguage('es'))

    expect(result.current.language).toBe('es')
    expect(i18n.t('nav.signals')).toBe('Señales')
    expect(settingsStore.getState().settings.language).toBe('es')
  })

  it('ignores a language the app does not have', () => {
    const { result, settingsStore } = renderLanguageHook('de')

    act(() => result.current.setLanguage('fr'))

    expect(result.current.language).toBe('de')
    expect(settingsStore.getState().settings.language).not.toBe('fr')
  })

  it('keeps the document language in sync for screen readers', () => {
    const { result } = renderLanguageHook('de')
    expect(document.documentElement.lang).toBe('de')

    act(() => result.current.setLanguage('en'))

    expect(document.documentElement.lang).toBe('en')
  })
})
