import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createFingerprintStore } from '@/fingerprint/store/fingerprint.store'
import { ReportActions } from '@/report/components/report-actions/report-actions.component'
import type { SignalDefinition, SignalReading } from '@/signals/types/signal.types'
import { renderWithProviders } from '@/test/render.utils'

/** A store reading one CPU signal whose value comes from `cores`. */
function cpuStore(cores: () => number) {
  const definition: SignalDefinition = {
    id: 'cpu',
    category: 'device',
    source: 'script',
    identifies: 1,
    stability: 1,
    entropyBits: 2,
    partOfId: true,
    collect: async (): Promise<SignalReading> => ({
      status: 'ok',
      value: cores(),
      summary: { key: 'cpuCores' },
    }),
  }
  return createFingerprintStore([definition])
}

describe('ReportActions', () => {
  it('copies the report to the clipboard and says so', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ReportActions />, { fingerprintStore: cpuStore(() => 8) })
    const copy = screen.getByRole('button', { name: 'Copy my report' })
    await waitFor(() => expect(copy).toBeEnabled())

    await user.click(copy)

    expect(await screen.findByText('Report copied: a JSON summary of every reading is on your clipboard.')).toBeInTheDocument()
    const copied = JSON.parse(await navigator.clipboard.readText())
    expect(copied.signals[0]).toMatchObject({ id: 'cpu', value: 8 })
  })

  it('says so when the browser refuses the clipboard', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new DOMException('no', 'NotAllowedError'))
    renderWithProviders(<ReportActions />, { fingerprintStore: cpuStore(() => 8) })
    const copy = screen.getByRole('button', { name: 'Copy my report' })
    await waitFor(() => expect(copy).toBeEnabled())

    await user.click(copy)

    expect(await screen.findByText(/Could not copy/)).toBeInTheDocument()
  })

  it('reads again and tells whether the ID changed', async () => {
    const user = userEvent.setup()
    let cores = 8
    renderWithProviders(<ReportActions />, { fingerprintStore: cpuStore(() => cores) })
    const again = screen.getByRole('button', { name: 'Read again' })
    await waitFor(() => expect(again).toBeEnabled())

    await user.click(again)
    expect(await screen.findByText('Read again: your ID did not change.')).toBeInTheDocument()

    cores = 4
    await user.click(again)
    expect(await screen.findByText('Read again: your ID changed, so something randomises your signals.')).toBeInTheDocument()
  })

  it('replaces its message instead of stacking the same one', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ReportActions />, { fingerprintStore: cpuStore(() => 8) })
    const copy = screen.getByRole('button', { name: 'Copy my report' })
    await waitFor(() => expect(copy).toBeEnabled())

    await user.click(copy)
    await screen.findByText(/^Report copied/)
    await user.click(copy)
    await user.click(screen.getByRole('button', { name: 'Read again' }))

    expect(await screen.findByText('Read again: your ID did not change.')).toBeInTheDocument()
    expect(screen.queryByText(/^Report copied/)).not.toBeInTheDocument()
  })

  it('waits while the browser is being read', () => {
    const store = createFingerprintStore([])
    store.getState().startReading()

    renderWithProviders(<ReportActions />, { fingerprintStore: store })

    expect(screen.getByRole('button', { name: 'Download report' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Copy my report' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Read again' })).toBeDisabled()
  })

  it('says beside the download what the file holds', () => {
    renderWithProviders(<ReportActions />)

    expect(screen.getByRole('button', { name: 'Download report' })).toHaveAccessibleDescription(/your IP address included/)
  })

  it('is translated', () => {
    renderWithProviders(<ReportActions />, { language: 'es' })

    expect(screen.getByRole('button', { name: 'Descargar informe' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copiar mi informe' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Leer de nuevo' })).toBeInTheDocument()
  })
})
