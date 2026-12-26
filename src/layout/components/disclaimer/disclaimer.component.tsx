import { Button } from 'minerva-ui-lib/components/button'
import { IconButton } from 'minerva-ui-lib/components/icon-button'
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from 'minerva-ui-lib/components/popover'
import { Text } from 'minerva-ui-lib/components/text'
import { XIcon } from 'minerva-ui-lib/icons'
import { useTranslation } from 'react-i18next'

/** Translation keys of the disclaimer's paragraphs, in reading order. */
const DISCLAIMER_PARAGRAPHS = ['footer.disclaimer.note', 'footer.disclaimer.requests', 'footer.disclaimer.cssProbe'] as const

/**
 * The "Disclaimer" button in the last row of the footer. Pressing it opens a popover above it with what
 * happens to the visitor's data, which outside requests the page makes (its own server and
 * Cloudflare's STUN server) and what the CSS-only probe keeps. The × in its top right corner, Escape
 * (both return focus to the button), pressing the button again or a click anywhere else closes it.
 */
export function Disclaimer() {
  const { t } = useTranslation()

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" className="-ms-4" />}>{t('footer.disclaimer.label')}</PopoverTrigger>
      {/* Stays below the header: focus on something under it would make the page jump. */}
      <PopoverContent side="top" className="max-h-[calc(var(--available-height)-6rem)] w-96 p-4">
        <div className="flex items-center justify-between gap-4">
          <PopoverTitle>{t('footer.disclaimer.title')}</PopoverTitle>
          <PopoverClose render={<IconButton aria-label={t('footer.disclaimer.close')} />}>
            <XIcon />
          </PopoverClose>
        </div>
        {DISCLAIMER_PARAGRAPHS.map((key) => (
          <Text key={key} size="label">
            {t(key)}
          </Text>
        ))}
      </PopoverContent>
    </Popover>
  )
}
