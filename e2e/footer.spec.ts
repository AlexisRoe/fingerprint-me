import { readFileSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'
import { SECTION_IDS } from '../src/shared/constants/sections.constants'

/** Opens the page and waits until it has been read and nothing covers it. */
async function open(page: Page): Promise<void> {
  await page.goto('/')
  await expect(page.getByTestId('id-card')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(page.locator('[inert]')).toHaveCount(0)
}

test.use({ locale: 'en-US' })

test('ends the page, with the report at the left, the sections beside it and the build line below both', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  const footer = page.getByRole('contentinfo')
  const download = await footer.getByRole('button', { name: 'Download report' }).boundingBox()
  const nav = await footer.getByRole('navigation', { name: 'All sections' }).boundingBox()
  const build = await footer.getByTestId('build-line').boundingBox()
  if (!download || !nav || !build) throw new Error('footer not laid out')

  expect(nav.x).toBeGreaterThan(download.x + download.width)
  expect(build.y).toBeGreaterThan(Math.max(download.y + download.height, nav.y + nav.height))
  await expect(footer.getByText(/Nothing about you is stored/)).toBeHidden()
})

test('leads to every section of the page', async ({ page }) => {
  await open(page)
  const links = page.getByRole('navigation', { name: 'All sections' }).getByRole('link')

  await expect(links).toHaveCount(Object.keys(SECTION_IDS).length)
  // Compared with the page itself, so that a section without an entry in the list is found too.
  const sections = await page.locator('main section[data-slot="section"]').evaluateAll((all) => all.map((section) => `#${section.id}`))
  const targets = await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')))
  expect(targets.toSorted()).toEqual(sections.toSorted())
  for (const link of await links.all()) {
    await link.click()
    const target = (await link.getAttribute('href')) ?? ''
    expect(new URL(page.url()).hash).toBe(target)
    await expect(page.locator(target)).toBeInViewport()
  }
})

test('saves the same report as it copies, and sends and stores nothing', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page)
  const id = ((await page.getByTestId('browser-id').textContent()) ?? '').replaceAll(' ', '')
  await page.waitForLoadState('networkidle')
  const requests: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith('blob:')) requests.push(request.url())
  })

  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download report' }).click()
  const file = await downloading
  await page.getByRole('button', { name: 'Copy my report' }).click()
  await expect(page.getByText(/^Report copied:/)).toBeVisible()

  expect(file.suggestedFilename()).toMatch(/^fingerprint-report-\d{4}-\d{2}-\d{2}\.json$/)
  const { generatedAt: _saved, ...saved } = JSON.parse(readFileSync(await file.path(), 'utf8'))
  const { generatedAt: _copied, ...copied } = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))
  expect(saved).toEqual(copied)
  expect(saved.browserId).toBe(id)
  expect(saved.signals).toHaveLength(39)
  expect(saved).not.toHaveProperty('behaviour')
  expect(requests).toEqual([])
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('puts the behaviour demo into the file only after the visitor ticked the box', async ({ page }) => {
  await open(page)
  await page.getByRole('checkbox', { name: 'Include in my report' }).check()

  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download report' }).click()

  expect(JSON.parse(readFileSync(await (await downloading).path(), 'utf8'))).toHaveProperty('behaviour')
})

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`goes back to the top with the keyboard, focus included (motion: ${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await open(page)
    const button = page.getByRole('button', { name: 'Back to top' })
    await button.focus()
    await expect(button).toBeInViewport()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000)

    const jumped = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)
    expect(jumped).toBe(reducedMotion === 'reduce' ? 'auto' : 'smooth')
    await page.keyboard.press('Enter')

    await expect(page.getByRole('link', { name: 'Fingerprint Inspector' })).toBeFocused()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('banner').getByRole('link', { name: 'Your fingerprint' })).toBeFocused()
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`shows GitHub, build and the way up on a small ${colorScheme} screen, inside the window`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.emulateMedia({ colorScheme })
    await open(page)
    const footer = page.getByRole('contentinfo')
    const github = footer.getByRole('link', { name: 'Source code on GitHub' })

    await expect(github).toHaveAttribute('href', 'https://github.com/AlexisRoe/minerva-fingerprint-me')
    for (const part of [github, footer.getByTestId('build-line'), footer.getByRole('button', { name: 'Back to top' })]) {
      const box = await part.boundingBox()
      expect(box?.x).toBeGreaterThanOrEqual(0)
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320)
    }
    const ink = await github.evaluate((link) => [getComputedStyle(link).color, getComputedStyle(link.querySelector('path') as Element).fill])
    expect(ink[1]).toBe(ink[0])
  })
}

for (const width of [320, 1280, 1800]) {
  test(`lets "Back to top" follow down the page and rest in the footer at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page)
    const button = page.getByRole('button', { name: 'Back to top' })
    const scrollTo = (top: number) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top)
    await expect(button).not.toBeInViewport()

    await page.locator('#signals').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
    await expect(button).toHaveCSS('position', 'fixed')
    await expect(button).toBeInViewport({ ratio: 1 })
    const floating = await button.boundingBox()
    expect((floating?.y ?? 0) + (floating?.height ?? 0)).toBe(800 - 16)

    await scrollTo(await page.evaluate(() => document.documentElement.scrollHeight))
    await expect(button).toHaveCSS('position', 'static')
    const resting = await button.boundingBox()
    // Stands on the same edge in both places, inside the last row of the footer.
    expect(resting?.x).toBe(floating?.x)
    const row = await page.getByTestId('footer-bottom').boundingBox()
    expect((resting?.x ?? 0) + (resting?.width ?? 0)).toBe((row?.x ?? 0) + (row?.width ?? 0))

    await page.locator('#checks').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
    await expect(button).toHaveCSS('position', 'fixed')
    await button.click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await expect(button).not.toBeInViewport()
  })
}

test('changes the place of "Back to top" without a jump', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const button = page.getByRole('button', { name: 'Back to top' })
  // Where the lower edge of its place in the footer meets the lower edge of the floating button.
  const meeting = await button.evaluate((element) => element.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 16)

  for (const [offset, position] of [
    [-4, 'fixed'],
    [4, 'static'],
  ] as const) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), meeting + offset)
    await expect(button).toHaveCSS('position', position)
    const bottom = await button.evaluate((element) => window.innerHeight - element.getBoundingClientRect().bottom)
    expect(Math.abs(bottom - 16)).toBeLessThanOrEqual(5)
  }
})

test('keeps "Back to top" in the footer on paper', async ({ page }) => {
  await open(page)
  await page.locator('#signals').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  const button = page.getByRole('button', { name: 'Back to top' })
  await expect(button).toHaveCSS('position', 'fixed')

  await page.emulateMedia({ media: 'print' })
  await expect(button).toHaveCSS('position', 'static')
})
