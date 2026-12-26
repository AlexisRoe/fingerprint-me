import { IconButton } from 'minerva-ui-lib/components/icon-button'
import { ArrowUpIcon } from 'minerva-ui-lib/icons'
import { useTranslation } from 'react-i18next'
import { useBackToTop } from '@/layout/hooks/use-back-to-top.hook'
import { useFloatingBackToTop } from '@/layout/hooks/use-floating-back-to-top.hook'
import { cx } from '@/shared/utils/cx.utils'

/**
 * The button that leads back to the top. Below the first section it floats in the lower right corner, on the edge of the
 * page's content; at the end of the page it rests in the last row of the footer. One button in both places, so the
 * keyboard meets it once. On paper it always stands in the footer.
 */
export function BackToTop() {
  const { t } = useTranslation()
  const backToTop = useBackToTop()
  const { floating, restingPlaceRef } = useFloatingBackToTop()

  return (
    // Keeps the place free while the button floats, so nothing in the footer moves.
    <div className="relative ms-auto size-9 pointer-coarse:size-11">
      <span ref={restingPlaceRef} className="absolute inset-x-0 bottom-0 h-px" />
      <IconButton
        variant="secondary"
        // 38.5rem is half the width of `Container` without its padding.
        className={cx(undefined, ['fixed right-4 bottom-4 z-30 sm:right-[max(1.5rem,calc(50%-38.5rem))] print:static', floating])}
        aria-label={t('footer.backToTop')}
        onClick={backToTop}
      >
        <ArrowUpIcon />
      </IconButton>
    </div>
  )
}
