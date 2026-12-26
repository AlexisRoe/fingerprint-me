import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useBackToTop } from '@/layout/hooks/use-back-to-top.hook'
import { PAGE_TOP_ID } from '@/shared/constants/sections.constants'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

describe('useBackToTop', () => {
  it('scrolls to the top and moves the focus there', () => {
    const scrollTo = vi.fn()
    vi.stubGlobal('scrollTo', scrollTo)
    const target = document.createElement('button')
    target.id = PAGE_TOP_ID
    document.body.append(target)

    renderHook(() => useBackToTop()).result.current()

    expect(target).toHaveFocus()
    // Without `behavior`, so the page's own style decides, which respects reduced motion.
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 })
  })

  it('still scrolls when there is nothing to focus', () => {
    const scrollTo = vi.fn()
    vi.stubGlobal('scrollTo', scrollTo)

    renderHook(() => useBackToTop()).result.current()

    expect(scrollTo).toHaveBeenCalledOnce()
  })
})
