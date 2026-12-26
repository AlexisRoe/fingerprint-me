import { useIntersectionObserver } from 'minerva-ui-lib/hooks/use-intersection-observer'
import { useEffect } from 'react'
import { SECTION_IDS } from '@/shared/constants/sections.constants'

/** Any part in view counts, however tall the first section is. */
const FIRST_SECTION_VIEW = { threshold: 0 } as const

/** The window without its lowest 16px, the distance the floating button keeps from the edge (`bottom-4`). */
const RESTING_PLACE_VIEW = { threshold: 0, rootMargin: '0px 0px -16px 0px' } as const

/** Where "Back to top" stands. */
export interface FloatingBackToTop {
  /** Whether it floats in the corner of the window. Otherwise it stands in the footer. */
  floating: boolean
  /** For a marker at the lower edge of its place in the footer. */
  restingPlaceRef: (element: HTMLElement | null) => void
}

/**
 * Lets "Back to top" float once the first section, with the fingerprint, has left the window, until its place in the
 * footer comes into view. The change happens where both places meet, so the button does not jump.
 *
 * @example
 * const { floating, restingPlaceRef } = useFloatingBackToTop();
 */
export function useFloatingBackToTop(): FloatingBackToTop {
  const [firstSectionRef, firstSection] = useIntersectionObserver<HTMLElement>(FIRST_SECTION_VIEW)
  const [restingPlaceRef, restingPlace] = useIntersectionObserver<HTMLElement>(RESTING_PLACE_VIEW)

  useEffect(() => {
    firstSectionRef(document.getElementById(SECTION_IDS.fingerprint))
    return () => firstSectionRef(null)
  }, [firstSectionRef])

  // `null` until the browser has looked: the button waits in the footer.
  return { floating: firstSection?.isIntersecting === false && restingPlace?.isIntersecting === false, restingPlaceRef }
}
