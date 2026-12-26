import { expect, type Page, test } from '@playwright/test'

/*
 * Light and dark mode (ADR 0017): the page follows the system, without a button, a flash or a stored value, and the
 * browser ID never depends on it.
 */

/** The background of the page in each mode, as the browser reports it. */
const BACKGROUNDS = { light: 'rgb(255, 255, 255)', dark: 'rgb(10, 10, 10)' } as const

/** The ID the page shows, once the browser has been read. */
async function readId(page: Page): Promise<string | null> {
  const id = page.getByTestId('browser-id')
  await expect(id).toHaveText(/^[0-9a-f]{4} /, { timeout: 15_000 })
  return id.textContent()
}

test.use({ locale: 'en-US' })

test('follows the system while it is open, keeps the ID and stores nothing', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const lightId = await readId(page)
  await expect(page.locator('html')).toHaveCSS('background-color', BACKGROUNDS.light)

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-ground', 'dark')
  await expect(page.locator('html')).toHaveCSS('background-color', BACKGROUNDS.dark)
  await page.getByRole('contentinfo').getByRole('button', { name: 'Read again' }).click()
  await expect(page.getByText('Read again: your ID did not change.')).toBeVisible({ timeout: 15_000 })
  expect(await readId(page)).toBe(lightId)

  await page.reload()
  expect(await readId(page)).toBe(lightId)
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie])).toEqual([0, 0, ''])
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`is ${colorScheme} before any script has run, so nothing flashes`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.route('**/*.js', (route) => route.abort())
    await page.goto('/')

    await expect(page.locator('html')).toHaveAttribute('data-ground', 'system')
    await expect(page.locator('html')).toHaveCSS('background-color', BACKGROUNDS[colorScheme])
  })
}

test('names a colour for the bar of the browser in each mode', async ({ page }) => {
  await page.goto('/')

  const colours = await page
    .locator('meta[name="theme-color"]')
    .evaluateAll((tags) => tags.map((tag) => [tag.getAttribute('media'), tag.getAttribute('content')]))
  expect(colours).toEqual([
    ['(prefers-color-scheme: light)', '#ffffff'],
    ['(prefers-color-scheme: dark)', '#0a0a0a'],
  ])
})

test('shows the test pictures on white in the dark mode too, because their colours are made for it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await readId(page)

  await expect(page.locator('#technical canvas').first().locator('..')).toHaveCSS('background-color', BACKGROUNDS.light)
})

for (const [colorScheme, ground, words] of [
  ['light', 'rgb(0, 0, 0)', 'rgb(255, 255, 255)'],
  ['dark', 'rgb(255, 255, 255)', 'rgb(10, 10, 10)'],
] as const) {
  test(`turns the colours of the ID card's title around on the ${colorScheme} page`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/')
    await readId(page)
    const title = page.getByTestId('id-card').getByText('Your browser ID')

    await expect(title).toHaveCSS('color', words)
    await expect(page.getByTestId('id-card').locator('[data-slot="stat-card-header"]')).toHaveCSS('background-color', ground)
  })
}
