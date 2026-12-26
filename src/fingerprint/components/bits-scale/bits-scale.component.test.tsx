import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BitsScale } from '@/fingerprint/components/bits-scale/bits-scale.component'
import { createFingerprintStore } from '@/fingerprint/store/fingerprint.store'
import type { Language } from '@/i18n/types/language.types'
import type { SignalDefinition } from '@/signals/types/signal.types'
import { renderWithProviders } from '@/test/render.utils'

/** Renders the scale for a browser that gives away `entropyBits`. */
function renderScale(entropyBits: number, language: Language = 'en') {
  const signal: SignalDefinition = {
    id: 'cpu',
    category: 'device',
    source: 'script',
    identifies: 1,
    stability: 1,
    entropyBits,
    partOfId: true,
    collect: async () => ({ status: 'ok', value: 8, summary: { key: 'cpuCores' } }),
  }
  return renderWithProviders(<BitsScale />, {
    language,
    fingerprintStore: createFingerprintStore([signal]),
  })
}

/** The rows of the list, from the smallest to the largest figure. */
const rows = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((item) => item.textContent)

describe('BitsScale', () => {
  it('shows where the visitor stands between groups people can picture', async () => {
    renderScale(25)

    expect(await screen.findByText('≈ 25 bits')).toBeInTheDocument()
    expect(rows()).toEqual(['A village of 1,000 people10 bits', 'A city of 1 million20 bits', 'You25 bits', 'The whole world, 8 billion people33 bits'])
  })

  it('puts the visitor below a group whose bits are exactly theirs, because that is enough', async () => {
    renderScale(33)

    await screen.findByText('≈ 33 bits')
    expect(rows().at(-1)).toBe('You33 bits')
  })

  it('stands at 0 until the browser has been read', async () => {
    renderScale(110)

    expect(screen.getByText('…')).toBeInTheDocument()
    expect(rows()[0]).toBe('You0 bits')
    await waitFor(() => expect(rows().at(-1)).toBe('You110 bits'))
  })

  it('needs no style attribute, which a stricter policy would block', async () => {
    const { container } = renderScale(25)

    await screen.findByText('≈ 25 bits')
    expect(container.querySelector('[style]')).toBeNull()
  })

  it('is translated', async () => {
    renderScale(40, 'de')

    expect(await screen.findByText('≈ 40 Bit')).toBeInTheDocument()
    expect(rows()).toEqual(['Ein Dorf mit 1.000 Menschen10 Bit', 'Eine Millionenstadt20 Bit', 'Die ganze Welt, 8 Milliarden Menschen33 Bit', 'Du40 Bit'])
  })
})
