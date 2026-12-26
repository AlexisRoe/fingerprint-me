import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

/**
 * Checks the page with axe against WCAG 2.2, levels A and AA, in every language and with an open signal card. axe finds
 * only part of all problems: keyboard use, focus and the reading order have tests of their own.
 * @see https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/** The languages of the page, by the locale that selects them. */
const LOCALES = ['en-US', 'de-DE', 'es-ES'] as const

/** Opens the page and waits until the reading is shown and nothing covers or fades it any more. */
async function openPage(page: Page, colorScheme: 'light' | 'dark' = 'light'): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme })
  await page.goto('/')
  await expect(page.getByTestId('id-card')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  // The page stays inert below the overlay for a moment longer, and axe skips what is inert.
  await expect(page.locator('[inert]')).toHaveCount(0)
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)))
}

/** The problems axe finds, each as one line with its rule and the elements. */
async function findProblems(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze()
  return violations.map(({ id, impact, nodes }) => `${id} (${impact}): ${nodes.map((node) => node.target.join(' ')).join(', ')}`)
}

for (const locale of LOCALES) {
  test.describe(`accessibility in ${locale}`, () => {
    test.use({ locale })

    test('axe finds no problem on the page', async ({ page }) => {
      await openPage(page)
      await expect(page.locator('html')).toHaveAttribute('lang', locale.slice(0, 2))

      expect(await findProblems(page)).toEqual([])
    })

    test('axe finds no problem on the dark page', async ({ page }) => {
      await openPage(page, 'dark')
      await expect(page.locator('html')).toHaveAttribute('data-ground', 'dark')

      expect(await findProblems(page)).toEqual([])
    })

    test('axe finds no problem with an open signal card and all its data', async ({ page }) => {
      await openPage(page)
      const card = page.getByTestId('signal-card').first()
      await card.getByRole('button').first().click()
      await expect(card.getByRole('button').first()).toHaveAttribute('aria-expanded', 'true')
      // The last button of an open card shows everything that was read.
      await card.getByRole('button').last().click()
      await expect(card.getByRole('button').last()).toHaveAttribute('aria-expanded', 'true')

      expect(await findProblems(page)).toEqual([])
    })
  })
}

test('axe finds a problem that is really there', async ({ page }) => {
  await openPage(page)
  await page.evaluate(() => document.querySelector('main')?.append(document.createElement('button')))

  expect(await findProblems(page)).toEqual([expect.stringContaining('button-name (critical)')])
})
