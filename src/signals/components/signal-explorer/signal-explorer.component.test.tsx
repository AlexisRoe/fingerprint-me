import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFingerprintStore } from '@/fingerprint/store/fingerprint.store'
import type { Language } from '@/i18n/types/language.types'
import { SignalExplorer } from '@/signals/components/signal-explorer/signal-explorer.component'
import type { SignalDefinition, SignalReading } from '@/signals/types/signal.types'
import { renderWithProviders } from '@/test/render.utils'

/** A definition with the given fields and reading. */
const definition = (id: SignalDefinition['id'], fields: Partial<SignalDefinition>, reading: SignalReading = { status: 'unsupported' }): SignalDefinition => ({
  id,
  category: 'device',
  source: 'script',
  identifies: 1,
  stability: 1,
  entropyBits: 1,
  partOfId: true,
  collect: async () => reading,
  ...fields,
})

const DEFINITIONS = [
  definition('screen', { identifies: 3, stability: 4 }),
  definition('voices', { category: 'browser', identifies: 4 }, { status: 'ok', value: [], summary: { key: 'voices', params: { count: 176 } } }),
  definition('timezone', { category: 'place', identifies: 2, keywords: 'time zeit hora' }),
]

/** Renders the explorer over the test signals. */
function renderExplorer(language: Language = 'en') {
  return renderWithProviders(<SignalExplorer />, {
    language,
    fingerprintStore: createFingerprintStore(DEFINITIONS),
  })
}

/** Names of the shown signal cards, in order. */
const cardNames = () => screen.queryAllByRole('heading', { level: 3 }).map((heading) => within(heading).getByTestId('signal-name').textContent)

describe('SignalExplorer', () => {
  it("is the 'signals' section titled with the number of signals", () => {
    renderExplorer()

    expect(screen.getByRole('region', { name: '3 signals, and where each one comes from' })).toHaveAttribute('id', 'signals')
  })

  it('lists every signal, most identifying first, and fills in readings as they arrive', async () => {
    renderExplorer()

    expect(cardNames()).toEqual(['Speech voices', 'Screen', 'Time zone'])
    expect(await screen.findByText('176 voices installed')).toBeInTheDocument()
    expect(screen.getByText('Showing 3 of 3 signals')).toBeInTheDocument()
  })

  it('searches, says how many match and clears the search', async () => {
    const user = userEvent.setup()
    renderExplorer()

    await user.type(screen.getByRole('searchbox', { name: 'Search signals' }), 'zeit')

    expect(cardNames()).toEqual(['Time zone'])
    expect(screen.getByText('Showing 1 of 3 signals')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(cardNames()).toHaveLength(3)
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
  })

  it('shows an empty state that quotes the search and offers a reset', async () => {
    const user = userEvent.setup()
    renderExplorer()

    await user.type(screen.getByRole('searchbox'), '<b>nothing</b>')

    expect(screen.getByText('No signal matches “<b>nothing</b>”.')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Reset filters' })[1] as HTMLElement)
    expect(cardNames()).toHaveLength(3)
  })

  it('filters by category, which starts at all, with an icon and a match count for each', async () => {
    const user = userEvent.setup()
    renderExplorer()
    const categories = screen.getByRole('combobox', { name: 'Category' })
    expect(categories).toHaveTextContent('All 3')

    await user.click(categories)
    const device = await screen.findByRole('option', { name: 'Device 1' })
    expect(device.querySelector('svg')).toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'Language and place 1' }))

    expect(categories).toHaveTextContent('Language and place 1')
    expect(categories.querySelector('svg')).toBeInTheDocument()
    expect(cardNames()).toEqual(['Time zone'])
  })

  it('filters by source, which starts at all, and resets the filters', async () => {
    const user = userEvent.setup()
    renderExplorer()
    const sources = screen.getByRole('combobox', { name: 'Seen by' })
    expect(sources).toHaveTextContent('All')

    await user.click(sources)
    await user.click(await screen.findByRole('option', { name: 'Server' }))
    expect(cardNames()).toEqual([])

    await user.click(screen.getAllByRole('button', { name: 'Reset filters' })[0] as HTMLElement)
    expect(sources).toHaveTextContent('All')
    expect(cardNames()).toHaveLength(3)
  })

  it('keeps a filter on when it is chosen again, so one is always active', async () => {
    const user = userEvent.setup()
    renderExplorer()
    const categories = screen.getByRole('combobox', { name: 'Category' })

    for (let round = 0; round < 2; round += 1) {
      await user.click(categories)
      await user.click(await screen.findByRole('option', { name: 'Device 1' }))
    }

    expect(categories).toHaveTextContent('Device 1')
    expect(cardNames()).toEqual(['Screen'])
  })

  it('sorts by name', async () => {
    const user = userEvent.setup()
    renderExplorer()

    await user.click(screen.getByRole('combobox', { name: 'Sort by' }))
    await user.click(await screen.findByRole('option', { name: 'Name A to Z' }))

    expect(cardNames()).toEqual(['Screen', 'Speech voices', 'Time zone'])
  })

  it('opens one card at a time', async () => {
    const user = userEvent.setup()
    renderExplorer()
    const screenToggle = screen.getByRole('button', { name: /^Screen/ })
    const voicesToggle = screen.getByRole('button', { name: /^Speech voices/ })

    await user.click(screenToggle)
    expect(screenToggle).toHaveAttribute('aria-expanded', 'true')

    await user.click(voicesToggle)
    await waitFor(() => expect(screenToggle).toHaveAttribute('aria-expanded', 'false'))
    expect(voicesToggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('is translated', () => {
    renderExplorer('de')

    expect(screen.getByRole('heading', { level: 2, name: '3 Signale und woher jedes stammt' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Signale durchsuchen' })).toBeInTheDocument()
  })
})
