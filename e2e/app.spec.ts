import { readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'

/** The version in `package.json`, which the served build must show. */
const PACKAGE_VERSION = (
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    version: string
  }
).version

/** The main heading in each language. */
const TITLES = {
  en: 'This is what your browser tells every website you visit',
  de: 'Das verrät dein Browser jeder Website, die du besuchst',
  es: 'Esto es lo que tu navegador cuenta a cada web que visitas',
} as const

/** Viewports the layout must work on, named by device class. */
const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'wide', width: 1440, height: 900 },
  { name: 'extra-wide', width: 1920, height: 1080 },
] as const

/** Collects console errors and uncaught exceptions, e.g. CSP or Trusted Types violations. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

test.use({ locale: 'en-US' })

test('loads under the production Content Security Policy without errors', async ({ page }) => {
  const errors = collectErrors(page)

  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: TITLES.en })).toBeVisible()
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
  expect(csp).toContain("require-trusted-types-for 'script'")
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(errors).toEqual([])
})

test('shows which build is served: build date, commit and version', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByTestId('build-line')).toHaveText(
    new RegExp(`^Built \\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2} UTC \\([0-9a-f]{7}\\) · v${PACKAGE_VERSION.replaceAll('.', '\\.')}$`),
  )
})

test('serves its font from its own origin under the CSP, and no longer the one of the old look', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/')

  // Headlines and text use fonts of the device. The mono font is only used for values, so load it explicitly.
  const loadedFaces = await page.evaluate(async () => {
    const families = ['Roboto Mono', 'Inter']
    const faces = await Promise.all(families.map((family) => document.fonts.load(`400 16px "${family}"`)))
    return faces.map((list) => list.length)
  })

  expect(loadedFaces[0]).toBeGreaterThan(0)
  expect(loadedFaces[1]).toBe(0)
  expect(errors).toEqual([])
})

for (const viewport of VIEWPORTS) {
  test(`fits the ${viewport.name} screen without sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1, name: TITLES.en })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('reaches the sections through a menu and switches language', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('navigation', { name: 'Sections', exact: true })).toBeHidden()
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.getByRole('dialog').getByRole('link', { name: 'Protect yourself' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page).toHaveURL(/#protect$/)
    await expect(page.getByRole('heading', { level: 2, name: 'Ways to avoid it, from extreme to light' })).toBeInViewport()
    await page.getByRole('button', { name: 'Language: English' }).click()
    await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()

    await expect(page.getByRole('heading', { level: 1, name: TITLES.de })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
    await expect(page.getByRole('button', { name: 'Sprache: Deutsch' })).toBeVisible()
  })
})

test.describe('on a desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('shows the section links and switches language through the language menu', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('navigation', { name: 'Sections', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'ES', exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: 'Language: English' }).click()
    await page.getByRole('menuitemradio', { name: 'Español' }).click()

    await expect(page.getByRole('heading', { level: 1, name: TITLES.es })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  })

  test('jumps to a section from the navigation', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('banner').getByRole('link', { name: 'Protect yourself' }).click()

    await expect(page).toHaveURL(/#protect$/)
    await expect(page.getByRole('heading', { level: 2, name: 'Ways to avoid it, from extreme to light' })).toBeInViewport()
  })
})

test('remembers the picked language after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')

  await page.getByRole('button', { name: 'Language: English' }).click()
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  await page.reload()

  await expect(page.getByRole('heading', { level: 1, name: TITLES.de })).toBeVisible()
})

test.describe('for a Spanish-speaking browser', () => {
  test.use({ locale: 'es-ES' })

  test('speaks Spanish on the first visit', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1, name: TITLES.es })).toBeVisible()
  })
})

test('covers the first load with the fingerprint being drawn, then shows the finished ID', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/')

  const overlay = page.getByRole('status').filter({ hasText: 'Reading your browser…' })
  await expect(overlay).toBeVisible()
  await expect(overlay.getByRole('img', { name: 'drawn from your ID' })).toBeVisible()

  await expect(overlay).toBeHidden({ timeout: 10_000 })
  await expect(page.getByTestId('browser-id')).toHaveText(/^[0-9a-f]{4} [0-9a-f]{4} [0-9a-f]{4}$/)
  // The ridge animation sets its delay through inline style; the CSP must allow it.
  expect(errors).toEqual([])
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('still covers the first load, then removes the overlay', async ({ page }) => {
    await page.goto('/')

    const overlay = page.getByRole('status').filter({ hasText: 'Reading your browser…' })
    await expect(overlay).toBeVisible()
    await expect(overlay).toBeHidden({ timeout: 10_000 })
    await expect(page.getByRole('heading', { level: 1, name: TITLES.en })).toBeVisible()
  })
})

test('opens the disclaimer above its link, fully on screen', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  const trigger = footer.getByRole('button', { name: 'Disclaimer', exact: true })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

  await trigger.click()

  const popover = page.getByRole('dialog', { name: 'Disclaimer' })
  await expect(popover).toBeVisible()
  await expect(popover).toContainText('Nothing about you is stored')
  await expect(popover).toContainText('stun.cloudflare.com')
  await expect(popover).toBeInViewport({ ratio: 1 })
  const popoverBox = await popover.boundingBox()
  const triggerBox = await trigger.boundingBox()
  if (!popoverBox || !triggerBox) throw new Error('disclaimer not laid out')
  expect(popoverBox.y + popoverBox.height).toBeLessThanOrEqual(triggerBox.y)

  const close = popover.getByRole('button', { name: 'Close disclaimer' })
  const closeBox = await close.boundingBox()
  if (!closeBox) throw new Error('close button not laid out')
  // The × sits in the popover's top right corner.
  expect(closeBox.x + closeBox.width).toBeGreaterThan(popoverBox.x + popoverBox.width - 24)
  expect(closeBox.y).toBeLessThan(popoverBox.y + 24)
  await close.click()
  await expect(popover).toBeHidden()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await page.keyboard.press('Escape')
  await expect(popover).toBeHidden()
  await expect(trigger).toBeFocused()
})
