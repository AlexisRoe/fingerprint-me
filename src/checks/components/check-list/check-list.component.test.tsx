import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CheckList } from '@/checks/components/check-list/check-list.component'
import { checkInput } from '@/checks/fixtures/check-input.fixtures'
import { createFingerprintStore } from '@/fingerprint/store/fingerprint.store'
import type { InfoResponse } from '@/shared/types/api.types'
import { renderWithProviders } from '@/test/render.utils'

/** A store holding a finished reading of `input`. */
function readStore(serverInfo?: (info: InfoResponse) => void) {
  const input = checkInput({ serverInfo })
  const store = createFingerprintStore([])
  store.getState().startReading()
  store.getState().finishReading({
    results: input.results,
    fingerprintId: 'a3f91c07e2b4',
    serverInfo: input.serverInfo,
  })
  return store
}

describe('CheckList', () => {
  it('lists every check with its outcome, what it found and why it matters', () => {
    renderWithProviders(<CheckList />, { fingerprintStore: readStore() })

    const section = screen.getByRole('region', {
      name: 'Does your browser tell a consistent story?',
    })
    expect(within(section).getByText('11 of 12 checks consistent')).toBeInTheDocument()
    const items = within(section).getAllByRole('listitem')
    expect(items).toHaveLength(12)
    const timezone = items.find((item) => within(item).queryByRole('heading', { name: 'Clock time zone vs. address location' }))
    expect(timezone).toHaveTextContent('Consistent')
    expect(timezone).toHaveTextContent('Your clock (Europe/Berlin) matches the time zone of your address (Europe/Berlin).')
    expect(timezone).toHaveTextContent('A VPN moves your address, but not your clock.')
  })

  it('shows a mismatch with the values that contradict each other', () => {
    renderWithProviders(<CheckList />, {
      fingerprintStore: readStore((info) => (info.location.timezone = 'America/New_York')),
    })

    expect(screen.getByText('10 of 12 checks consistent')).toBeInTheDocument()
    expect(screen.getByText('Mismatch')).toBeInTheDocument()
    expect(screen.getByText(/your address points to America\/New_York \(UTC-05:00\)/)).toBeInTheDocument()
  })

  it('gives only a mismatch a colour, and keeps its words and icon', () => {
    renderWithProviders(<CheckList />, {
      fingerprintStore: readStore((info) => (info.location.timezone = 'America/New_York')),
    })

    const mismatch = screen.getByText('Mismatch')
    expect(mismatch).toHaveAttribute('data-variant', 'warning')
    expect(mismatch.querySelector('svg')).toBeInTheDocument()
    const others = ['Consistent', 'Hint', 'Not checked'].flatMap((outcome) => screen.queryAllByText(outcome))
    expect(others).toHaveLength(11)
    for (const badge of others) expect(['default', 'secondary', 'outline']).toContain(badge.dataset.variant)
  })

  it('shows request data as text, never as markup', () => {
    const { container } = renderWithProviders(<CheckList />, {
      fingerprintStore: readStore((info) => (info.headers = [['accept-language', '<img src=x onerror="alert(1)">']])),
    })

    expect(screen.getByText(/<img src=x onerror="alert\(1\)">/)).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('waits for the reading before comparing, keeping a place for every check', () => {
    const store = createFingerprintStore([])
    store.getState().startReading()

    renderWithProviders(<CheckList />, { fingerprintStore: store })

    expect(screen.getByText('Comparing as soon as your browser has been read…')).toBeInTheDocument()
    expect(screen.getByRole('region', { busy: true })).toBeInTheDocument()
    // Every check already takes its place, so the page does not grow under a visitor who scrolls on.
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(12)
    expect(
      within(items[0] as HTMLElement).getByRole('heading', {
        name: 'WebRTC address vs. server address',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Waiting')).toHaveLength(12)
    for (const outcome of ['Consistent', 'Mismatch', 'Hint', 'Not checked']) {
      expect(screen.queryByText(outcome)).toBeNull()
    }
  })

  it('is translated', () => {
    renderWithProviders(<CheckList />, { fingerprintStore: readStore(), language: 'de' })

    expect(screen.getByRole('heading', { name: 'Erzählt dein Browser eine stimmige Geschichte?' })).toBeInTheDocument()
    expect(screen.getByText('11 von 12 Prüfungen stimmig')).toBeInTheDocument()
  })
})
