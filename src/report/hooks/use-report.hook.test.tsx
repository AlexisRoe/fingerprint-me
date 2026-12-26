import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBehaviourStore } from '@/behaviour/store/behaviour.store'
import { createFingerprintStore } from '@/fingerprint/store/fingerprint.store'
import { useReport } from '@/report/hooks/use-report.hook'
import type { SignalDefinition } from '@/signals/types/signal.types'
import { createTestProviders } from '@/test/render.utils'

const CPU: SignalDefinition = {
  id: 'cpu',
  category: 'device',
  source: 'script',
  identifies: 1,
  stability: 1,
  entropyBits: 2,
  partOfId: true,
  collect: async () => ({ status: 'ok', value: 8, summary: { key: 'cpuCores' } }),
}

/** Renders the hook over a store reading the CPU signal. */
function renderReport(writeText?: (text: string) => Promise<void>, behaviourStore = createBehaviourStore()) {
  if (writeText) vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  const fingerprintStore = createFingerprintStore([CPU])
  const { wrapper } = createTestProviders({ fingerprintStore, behaviourStore })
  return { ...renderHook(() => useReport(), { wrapper }), fingerprintStore }
}

/** Copies the report once reading is done and returns it parsed. */
async function copiedReport(behaviourStore = createBehaviourStore()) {
  const writeText = vi.fn(async (_text: string) => {})
  const { result } = renderReport(writeText, behaviourStore)
  await waitFor(() => expect(result.current.busy).toBe(false))
  await act(async () => {
    await result.current.copyReport()
  })
  return JSON.parse(writeText.mock.calls[0]?.[0] ?? '{}')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useReport', () => {
  it('copies the reading as JSON to the clipboard, with the ID and every check', async () => {
    const writeText = vi.fn(async (_text: string) => {})
    const { result, fingerprintStore } = renderReport(writeText)
    await waitFor(() => expect(result.current.busy).toBe(false))

    let copied: boolean | undefined
    await act(async () => {
      copied = await result.current.copyReport()
    })

    expect(copied).toBe(true)
    const report = JSON.parse(writeText.mock.calls[0]?.[0] ?? '{}')
    expect(report).toMatchObject({
      generator: 'minerva-fingerprint-me',
      browserId: fingerprintStore.getState().fingerprintId,
      identifyingBits: 2,
      signals: [{ id: 'cpu', status: 'ok', value: 8, partOfId: true }],
      server: null,
    })
    expect(report.checks).toHaveLength(12)
  })

  it('copies the behaviour demo only when the visitor ticked the box', async () => {
    const optedIn = createBehaviourStore()
    optedIn.getState().setIncludeInReport(true)

    expect(await copiedReport()).not.toHaveProperty('behaviour')
    expect(await copiedReport(optedIn)).toMatchObject({
      behaviour: { typing: null, likelihood: { verdict: 'unsure' } },
    })
  })

  it('reports failure when the browser refuses the clipboard', async () => {
    const writeText = vi.fn(async () => Promise.reject(new DOMException('denied', 'NotAllowedError')))
    const { result } = renderReport(writeText)
    await waitFor(() => expect(result.current.busy).toBe(false))

    await expect(result.current.copyReport()).resolves.toBe(false)
  })

  it('reports failure when the browser has no clipboard', async () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: undefined })
    const { result } = renderReport()
    await waitFor(() => expect(result.current.busy).toBe(false))

    await expect(result.current.copyReport()).resolves.toBe(false)
  })

  it('is busy while reading and reads again on request', async () => {
    const { result } = renderReport(async () => {})
    expect(result.current.busy).toBe(true)
    await waitFor(() => expect(result.current.busy).toBe(false))

    let outcome: string | undefined
    await act(async () => {
      outcome = await result.current.readAgain()
    })

    expect(outcome).toBe('same')
  })

  it('saves the same report as a JSON file, named after the day and without the ID', async () => {
    const writeText = vi.fn(async (_text: string) => {})
    const { result, fingerprintStore } = renderReport(writeText)
    const saved: { name: string; type: string; blob: Blob }[] = []
    let blob = new Blob()
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, {
        createObjectURL: (made: Blob) => {
          blob = made
          return 'blob:report'
        },
        revokeObjectURL: () => {},
      }),
    )
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push({ name: this.download, type: blob.type, blob })
    })
    await waitFor(() => expect(result.current.busy).toBe(false))

    act(() => result.current.downloadReport())
    await act(async () => {
      await result.current.copyReport()
    })

    expect(saved).toHaveLength(1)
    const [file] = saved
    expect(file?.name).toMatch(/^fingerprint-report-\d{4}-\d{2}-\d{2}\.json$/)
    expect(file?.name).not.toContain(fingerprintStore.getState().fingerprintId)
    expect(file?.type).toBe('application/json')
    const text = (await file?.blob.text()) ?? '{}'
    const { generatedAt: _saved, ...download } = JSON.parse(text)
    const { generatedAt: _copied, ...copy } = JSON.parse(writeText.mock.calls[0]?.[0] ?? '{}')
    expect(download).toEqual(copy)
  })

  it('never sends the report anywhere', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const { result } = renderReport(async () => {})
    await waitFor(() => expect(result.current.busy).toBe(false))

    await act(async () => {
      await result.current.copyReport()
    })

    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
