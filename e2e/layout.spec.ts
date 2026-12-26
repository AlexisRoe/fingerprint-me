import { expect, type Locator, type Page, test } from '@playwright/test'

/**
 * Layout of the page on phone, tablet and desktop (issue #10): grids are aligned, cards of a grid are
 * always the same size and text shown in several columns lines up.
 */

/** A screen size the layout is checked on, with the columns each grid is expected to show there. */
interface LayoutViewport {
  /** Name used in the test titles. */
  name: string
  /** Viewport width in CSS pixels. */
  width: number
  /** Viewport height in CSS pixels. */
  height: number
  /** Signal cards per row. */
  signalColumns: number
  /** Whether there is room for content beside a headline or a large card. */
  sideBySide: boolean
  /** Consistency checks per row. */
  checkColumns: number
}

/** The content is at most 1280px wide, so wide screens show the same columns as a desktop. */
const VIEWPORTS: readonly LayoutViewport[] = [
  {
    name: 'phone',
    width: 390,
    height: 844,
    signalColumns: 1,
    sideBySide: false,
    checkColumns: 1,
  },
  {
    name: 'tablet',
    width: 768,
    height: 1024,
    signalColumns: 2,
    sideBySide: false,
    checkColumns: 2,
  },
  {
    name: 'desktop',
    width: 1280,
    height: 800,
    signalColumns: 3,
    sideBySide: true,
    checkColumns: 3,
  },
  {
    name: 'wide',
    width: 1440,
    height: 900,
    signalColumns: 3,
    sideBySide: true,
    checkColumns: 3,
  },
  {
    name: 'extra-wide',
    width: 1920,
    height: 1080,
    signalColumns: 3,
    sideBySide: true,
    checkColumns: 3,
  },
]

/** Allowed difference in CSS pixels between two positions or sizes that should match. */
const TOLERANCE = 1

/** Position and size of an element in CSS pixels. */
interface Box {
  /** Left edge. */
  x: number
  /** Top edge. */
  y: number
  /** Width. */
  width: number
  /** Height. */
  height: number
}

/** The boxes of every element the locator matches, in document order. */
async function boxes(locator: Locator): Promise<Box[]> {
  return locator.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect()
      return { x: rect.x, y: rect.y + window.scrollY, width: rect.width, height: rect.height }
    }),
  )
}

/** How many different left edges the boxes have, i.e. the columns they are laid out in. */
function columnCount(items: Box[]): number {
  const lefts: number[] = []
  for (const item of items) {
    if (!lefts.some((left) => Math.abs(left - item.x) <= TOLERANCE)) lefts.push(item.x)
  }
  return lefts.length
}

/** Expects every number to be within {@link TOLERANCE} of the first one. */
function expectAllEqual(values: number[], what: string): void {
  const [first] = values
  if (first === undefined) throw new Error(`${what}: nothing to compare`)
  for (const value of values) {
    expect(Math.abs(value - first), `${what}: ${values.join(', ')}`).toBeLessThanOrEqual(TOLERANCE)
  }
}

/** The box of the first element the locator matches; fails the test if there is none. */
async function firstBox(locator: Locator): Promise<Box> {
  const [box] = await boxes(locator)
  if (!box) throw new Error('element not found')
  return box
}

/**
 * Waits until the web fonts are in use. Until then the browser shows a system font, whose width depends on the computer,
 * so a measurement would say nothing about the layout.
 */
async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(async () => {
    // Fonts only start to load with the first layout, and `ready` does not wait for what has not started.
    document.body.getBoundingClientRect()
    await document.fonts.ready
  })
}

/** Opens the page at the given size and waits until the browser has been read. */
async function openPage(page: Page, viewport: LayoutViewport): Promise<void> {
  await page.setViewportSize({ width: viewport.width, height: viewport.height })
  await page.goto('/')
  await expect(page.getByTestId('id-card')).toHaveAttribute('aria-busy', 'false', {
    timeout: 15_000,
  })
  await waitForFonts(page)
}

/** The closed signal cards of the explorer. */
function closedCards(page: Page): Locator {
  return page.locator('[data-testid="signal-card"][data-closed]')
}

/** The one open signal card of the explorer. */
function openCard(page: Page): Locator {
  return page.locator('[data-testid="signal-card"][data-open]')
}

test.use({ locale: 'en-US' })

for (const viewport of VIEWPORTS) {
  test.describe(`on a ${viewport.name} screen`, () => {
    test(`lays the signal cards out in ${viewport.signalColumns} column(s)`, async ({ page }) => {
      await openPage(page, viewport)

      expect(columnCount(await boxes(closedCards(page)))).toBe(viewport.signalColumns)
    })

    test('gives every closed signal card the same size', async ({ page }) => {
      await openPage(page, viewport)
      const cards = await boxes(closedCards(page))

      expectAllEqual(
        cards.map((card) => card.width),
        'card widths',
      )
      expectAllEqual(
        cards.map((card) => card.height),
        'card heights',
      )
    })

    test('lines up the names, values and ratings of every signal card', async ({ page }) => {
      await openPage(page, viewport)
      const cards = await boxes(closedCards(page))

      for (const part of ['name', 'value', 'ratings']) {
        const parts = await boxes(closedCards(page).getByTestId(`signal-${part}`))
        expectAllEqual(
          parts.map((box, index) => box.y - (cards[index]?.y ?? Number.NaN)),
          `${part} offsets`,
        )
      }
    })

    test('opens a card across the full width without leaving a hole', async ({ page }) => {
      await openPage(page, viewport)
      const grid = await firstBox(page.getByTestId('signal-grid'))

      await closedCards(page).nth(1).getByRole('button').click()
      const open = await firstBox(openCard(page))
      const above = (await boxes(closedCards(page))).filter((card) => card.y < open.y)

      expect(Math.abs(open.width - grid.width)).toBeLessThanOrEqual(TOLERANCE)
      const value = await firstBox(openCard(page).getByTestId('signal-value'))
      expect(value.height, 'the open card shows its value').toBeGreaterThan(0)
      expect(above.length % viewport.signalColumns).toBe(0)
    })

    test('shows the fingerprint beside the headline, or below it without room', async ({ page }) => {
      await openPage(page, viewport)
      const title = await firstBox(page.getByRole('heading', { level: 1 }))
      const drawing = await firstBox(page.getByTestId('hero-drawing').getByRole('img'))
      const card = await firstBox(page.getByTestId('id-card'))

      if (viewport.sideBySide) {
        expect(drawing.x).toBeGreaterThanOrEqual(title.x + title.width)
        expect(drawing.width).toBeGreaterThan(viewport.width / 4 - 60)
      } else {
        expect(drawing.y).toBeGreaterThan(title.y + title.height)
      }
      expect(drawing.x + drawing.width).toBeLessThanOrEqual(viewport.width)
      expect(card.y).toBeGreaterThanOrEqual(drawing.y + drawing.height)
    })

    test("sets one wide 'what it means' card above three equal ones", async ({ page }) => {
      await openPage(page, viewport)
      const [wide, ...small] = await boxes(page.getByTestId('meaning-card'))
      const [first] = small
      if (!wide || !first) throw new Error('cards not found')

      expect(small).toHaveLength(3)
      expect(columnCount(small)).toBe(viewport.sideBySide ? 3 : 1)
      expect(first.y).toBeGreaterThan(wide.y + wide.height)
      expectAllEqual(
        small.map((card) => card.width),
        'small card widths',
      )
      if (viewport.sideBySide) {
        expectAllEqual(
          small.map((card) => card.height),
          'small card heights',
        )
        const last = small[2]
        expectAllEqual([wide.x + wide.width, (last?.x ?? 0) + (last?.width ?? 0)], 'right edges')
      }
    })

    test("connects the 'how this page works' steps below each other", async ({ page }) => {
      await openPage(page, viewport)
      const steps = await boxes(page.getByTestId('how-item'))
      const title = await firstBox(page.getByRole('heading', { name: 'How this page works' }))
      const [first] = steps
      if (!first) throw new Error('steps not found')

      expect(steps).toHaveLength(3)
      expect(columnCount(steps)).toBe(1)
      steps.slice(1).forEach((step, index) => {
        const before = steps[index]
        // No gap: the line that joins two steps belongs to the lower one.
        expectAllEqual([step.y, (before?.y ?? 0) + (before?.height ?? 0)], `step ${index + 2}`)
      })
      if (viewport.sideBySide) expect(first.x).toBeGreaterThan(title.x + title.width)
      else expect(first.y).toBeGreaterThan(title.y + title.height)
    })

    test('lines up the columns of every protection rung', async ({ page }) => {
      await openPage(page, viewport)

      for (const part of ['rank', 'name', 'cost', 'bar']) {
        const parts = await boxes(page.getByTestId(`rung-${part}`))
        expect(parts).toHaveLength(6)
        expectAllEqual(
          parts.map((box) => box.x),
          `${part} left edges`,
        )
      }
      expectAllEqual(
        (await boxes(page.getByTestId('rung-bar'))).map((bar) => bar.width),
        'bar widths',
      )
    })

    test('keeps every section on one ground, without bands of another colour', async ({ page }) => {
      await openPage(page, viewport)

      const colours = await page.locator('main > section').evaluateAll((sections) => sections.map((section) => getComputedStyle(section).backgroundColor))

      expect(colours).toHaveLength(10)
      expect(new Set(colours)).toEqual(new Set(['rgba(0, 0, 0, 0)']))
    })

    test("starts each trade-off level with its rung's description", async ({ page }) => {
      await openPage(page, viewport)
      const descriptions = await boxes(page.getByTestId('rung-description'))
      const costs = await boxes(page.getByTestId('rung-cost'))

      expect(costs).toHaveLength(descriptions.length)
      costs.forEach((cost, index) => {
        const description = descriptions[index]
        if (!description) throw new Error('description not found')
        // Side by side (desktop and wider): same top. Stacked (tablet, phone): below the description.
        if (cost.x > description.x + TOLERANCE) {
          expect(Math.abs(cost.y - description.y), `rung ${index + 1}`).toBeLessThanOrEqual(TOLERANCE)
        } else {
          expect(cost.y, `rung ${index + 1}`).toBeGreaterThan(description.y)
        }
      })
    })

    test(`gives every consistency check the same size, ${viewport.checkColumns} per row`, async ({ page }) => {
      await openPage(page, viewport)
      const items = await boxes(page.getByTestId('check-item'))

      expect(columnCount(items)).toBe(viewport.checkColumns)
      expectAllEqual(
        items.map((item) => item.width),
        'check widths',
      )
      expectAllEqual(
        items.map((item) => item.height),
        'check heights',
      )
    })
  })
}

for (const locale of ['en-US', 'de-DE', 'es-ES']) {
  test.describe(`header navigation in ${locale}`, () => {
    test.use({ locale })

    test('fits every section link on one line at the narrowest width that shows them', async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 768 })
      await page.goto('/')
      const header = page.getByRole('banner')
      const links = header.getByRole('navigation').getByRole('link')
      await expect(links).toHaveCount(6)
      await waitForFonts(page)

      const items = await boxes(links)
      expectAllEqual(
        items.map((item) => item.y),
        'top edges',
      )
      expectAllEqual(
        items.map((item) => item.height),
        'heights',
      )
      const lines = await links.evaluateAll((elements) =>
        elements.map((element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          return range.getClientRects().length
        }),
      )
      expect(lines).toEqual([1, 1, 1, 1, 1, 1])

      const languageButton = await firstBox(header.locator('button[aria-haspopup="menu"]'))
      const last = items[items.length - 1]
      expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThanOrEqual(languageButton.x)
    })
  })
}

test('lists the section links in the order of the sections on the page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const links = page.getByRole('banner').getByRole('navigation').getByRole('link')
  await expect(links).toHaveCount(6)
  const targets = await links.evaluateAll((elements) => elements.map((element) => element.getAttribute('href') ?? ''))

  const tops: number[] = []
  for (const target of targets) tops.push((await firstBox(page.locator(target))).y)

  expect(tops).toEqual([...tops].sort((a, b) => a - b))
})

for (const width of [320, 1280]) {
  test(`keeps the bar at the top and at both sides at ${width}px, also after scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const bar = page.getByRole('banner')
    await expect(bar).toBeVisible()

    for (const top of [0, 1500]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top)
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(top)
      const box = await bar.boundingBox()
      expect(box).toMatchObject({ x: 0, y: 0 })
      // Without a scrollbar that takes room, the page is as wide as the window.
      expect(box?.width).toBe(await page.evaluate(() => document.documentElement.clientWidth))
    }
  })
}

for (const width of [320, 1280]) {
  test(`keeps the words of the cookie table away from its frame at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const table = page.locator('#meaning').getByRole('table')
    await expect(table).toBeVisible()

    const insets = await table.locator('tr > :first-child').evaluateAll((cells) =>
      cells.map((cell) => {
        const words = document.createRange()
        words.selectNodeContents(cell)
        return words.getBoundingClientRect().left - (cell.closest('table') as Element).getBoundingClientRect().left
      }),
    )
    expect(insets).toHaveLength(5)
    expect(Math.min(...insets)).toBeGreaterThanOrEqual(8)
  })
}

for (const locale of ['en-US', 'de-DE', 'es-ES']) {
  test.describe(`on the smallest phone in ${locale}`, () => {
    test.use({ locale, viewport: { width: 320, height: 568 } })

    test('shows all columns of the cookie table without scrolling sideways', async ({ page }) => {
      await page.goto('/')
      const box = page.locator('#meaning [data-slot="table-container"]')
      await expect(box).toBeVisible()

      expect(await box.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
    })

    test('opens the disclaimer below the header, without moving the page', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/')
      await expect(page.getByTestId('id-card')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
      await expect(page.locator('[inert]')).toHaveCount(0)
      const button = page.getByRole('contentinfo').locator('[data-slot="popover-trigger"]')
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      await expect(button).toBeInViewport()
      const before = await page.evaluate(() => window.scrollY)

      await button.click()
      const panel = page.locator('[data-slot="popover-content"]')
      await expect(panel.getByRole('button')).toBeFocused()

      expect(await page.evaluate(() => window.scrollY)).toBe(before)
      const header = await page.getByRole('banner').boundingBox()
      expect((await panel.boundingBox())?.y).toBeGreaterThanOrEqual(header?.height ?? Number.POSITIVE_INFINITY)
    })
  })
}

for (const locale of ['en-US', 'de-DE', 'es-ES']) {
  test.describe(`filters of the signals in ${locale}`, () => {
    test.use({ locale })

    for (const width of [768, 1280]) {
      test(`stand in one row below the search, with no words cut off, at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto('/')
        const lists = page.locator('#signals').getByRole('combobox')
        await expect(lists).toHaveCount(3)
        const search = await page.locator('#signals').getByRole('searchbox').boundingBox()
        const boxes = await Promise.all((await lists.all()).map((list) => list.boundingBox()))

        expect(new Set(boxes.map((box) => box?.y)).size).toBe(1)
        expect(boxes[0]?.y).toBeGreaterThan((search?.y ?? 0) + (search?.height ?? 0))
        const cut = await lists.evaluateAll((triggers) =>
          triggers.map((trigger) => Math.max(...[...trigger.querySelectorAll('.truncate')].map((words) => words.scrollWidth - words.clientWidth))),
        )
        expect(cut).toEqual([0, 0, 0])
      })
    }
  })
}

for (const width of [320, 1280]) {
  test(`makes the GPU timing card as wide as the ID card at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    const gpu = await page.locator('#gpu-timing [data-slot="card"]').boundingBox()
    const id = await page.getByTestId('id-card').boundingBox()

    expect(gpu?.x).toBe(id?.x)
    expect(gpu?.width).toBe(id?.width)
  })
}
