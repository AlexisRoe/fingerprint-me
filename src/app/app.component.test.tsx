import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/app/app.component'
import { createBehaviourStore } from '@/behaviour/store/behaviour.store'
import { createFingerprintStore } from '@/fingerprint/store/fingerprint.store'
import { resolveLanguage } from '@/i18n/services/language-detection.service'
import { createI18n } from '@/i18n/utils/create-i18n.utils'
import { createSettingsStore } from '@/settings/store/settings.store'
import { installMatchMedia } from '@/test/match-media.utils'

/**
 * Loads the page the way `main.tsx` does: settings from storage, then the language from the saved
 * choice or the browser's languages.
 */
function loadPage(browserLanguages: readonly string[] = ['en-US']) {
  const settingsStore = createSettingsStore()
  const language = resolveLanguage(settingsStore.getState().settings.language, browserLanguages)
  return render(
    <App settingsStore={settingsStore} fingerprintStore={createFingerprintStore([])} behaviourStore={createBehaviourStore()} i18n={createI18n(language)} />,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('shows header, page and footer in English by default', () => {
    installMatchMedia(false)
    loadPage(['fr-FR'])

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'content')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'This is what your browser tells every website you visit',
      }),
    ).toBeInTheDocument()
  })

  it("speaks the browser's language on a first visit", () => {
    installMatchMedia(false)
    loadPage(['de-AT', 'en'])

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Das verrät dein Browser jeder Website, die du besuchst',
      }),
    ).toBeInTheDocument()
  })

  it('keeps the picked language after a reload, whatever the browser prefers', async () => {
    installMatchMedia(false)
    const user = userEvent.setup()
    const firstVisit = loadPage(['en-US'])

    await user.click(screen.getByRole('button', { name: 'Language: English' }))
    await user.click(await screen.findByRole('menuitemradio', { name: 'Español' }))
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Esto es lo que tu navegador cuenta a cada web que visitas',
      }),
    ).toBeInTheDocument()
    firstVisit.unmount()

    loadPage(['de-DE'])
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Esto es lo que tu navegador cuenta a cada web que visitas',
      }),
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('es')
  })

  it('follows the system between light and dark while it is open, and stores nothing about it', () => {
    const media = installMatchMedia(false)
    loadPage()
    expect(document.documentElement).toHaveAttribute('data-ground', 'light')
    const stored = JSON.stringify(localStorage)

    act(() => media.setMatches(true))
    expect(document.documentElement).toHaveAttribute('data-ground', 'dark')

    act(() => media.setMatches(false))
    expect(document.documentElement).toHaveAttribute('data-ground', 'light')
    expect(JSON.stringify(localStorage)).toBe(stored)
  })
})
