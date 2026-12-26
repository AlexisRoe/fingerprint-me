import { useCallback } from 'react'
import { PAGE_TOP_ID } from '@/shared/constants/sections.constants'

/**
 * Takes the visitor back to the top of the page, keyboard focus included: it lands on the app's name in the header, so
 * the next Tab reaches the navigation. The page scrolls smoothly, or jumps when the visitor prefers reduced motion.
 *
 * @example
 * const backToTop = useBackToTop();
 */
export function useBackToTop(): () => void {
  return useCallback(() => {
    // Focus alone would scroll nowhere, because the header is always in view.
    document.getElementById(PAGE_TOP_ID)?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [])
}
