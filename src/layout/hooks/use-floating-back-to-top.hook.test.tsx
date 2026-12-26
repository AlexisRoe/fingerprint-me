import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFloatingBackToTop } from '@/layout/hooks/use-floating-back-to-top.hook'
import { SECTION_IDS } from '@/shared/constants/sections.constants'

/** What to call when an element comes into view or leaves it, for each observed element. */
const reports = new Map<Element, (inView: boolean) => void>()

/** An `IntersectionObserver` whose reports the test decides. */
class FakeObserver {
  readonly #report: IntersectionObserverCallback
  constructor(report: IntersectionObserverCallback) {
    this.#report = report
  }
  observe(element: Element) {
    reports.set(element, (isIntersecting) => this.#report([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver))
  }
  disconnect() {}
}

/** Renders the hook with a first section and a place in the footer; `see` says which of the two are in view. */
function setup() {
  const firstSection = document.createElement('section')
  firstSection.id = SECTION_IDS.fingerprint
  const place = document.createElement('span')
  document.body.append(firstSection, place)
  const { result } = renderHook(() => useFloatingBackToTop())
  act(() => result.current.restingPlaceRef(place))
  const see = (view: { firstSection: boolean; place: boolean }) =>
    act(() => {
      reports.get(firstSection)?.(view.firstSection)
      reports.get(place)?.(view.place)
    })
  return { result, see }
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', FakeObserver)
})

afterEach(() => {
  vi.unstubAllGlobals()
  reports.clear()
  document.body.replaceChildren()
})

describe('useFloatingBackToTop', () => {
  it('waits in the footer until the browser has looked', () => {
    expect(setup().result.current.floating).toBe(false)
  })

  it.each([
    { where: 'at the top', firstSection: true, place: false, floating: false },
    { where: 'in between', firstSection: false, place: false, floating: true },
    { where: 'at the end', firstSection: false, place: true, floating: false },
    { where: 'on a page that fits the window', firstSection: true, place: true, floating: false },
  ])('floats only between the first section and the footer: $where', ({ firstSection, place, floating }) => {
    const { result, see } = setup()

    see({ firstSection, place })

    expect(result.current.floating).toBe(floating)
  })

  it('stays in the footer on a page without the first section', () => {
    expect(renderHook(() => useFloatingBackToTop()).result.current.floating).toBe(false)
  })
})
