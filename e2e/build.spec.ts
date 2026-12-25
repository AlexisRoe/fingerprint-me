import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

/*
 * What the build adds to the app's files for Cloudflare. The library writes it, so these tests look at the built files and
 * at what the local Worker makes of them, and compare with the headers the owner decided on (ADR 0016).
 */

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
}

/** The lines of a `_headers` file as `path name: value`, sorted, and the parts of each value sorted too. */
function headerLines(text: string): string[] {
  let path = ''
  const lines: string[] = []
  for (const line of text.split('\n')) {
    if (line.trim() === '' || line.startsWith('#')) continue
    if (!line.startsWith(' ')) {
      path = line.trim()
      continue
    }
    const [name = '', value = ''] = line.trim().split(/: (.*)/)
    lines.push(`${path} ${name.toLowerCase()}: ${value.split(/[;,] /).toSorted().join(' | ')}`)
  }
  return lines.toSorted()
}

test('writes exactly the headers the owner decided on into the build', () => {
  const lines = headerLines(read('dist/_headers'))

  expect(lines).toHaveLength(13)
  expect(lines).toEqual(headerLines(read('src/app/config/fixtures/headers.fixture.txt')))
})

test('puts the policy of the header into the page as well, without the part a meta tag cannot carry', async ({ page }) => {
  const response = await page.goto('/')
  const policy = response?.headers()['content-security-policy'] ?? ''
  const metaTag = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')

  expect(policy).toContain("; frame-ancestors 'none'")
  expect(metaTag).toBe(policy.replace("; frame-ancestors 'none'", ''))
})

test('publishes no source map', async ({ request }) => {
  const script = /\/assets\/index-[\w-]+\.js/.exec(await (await request.get('/')).text())?.[0] ?? ''
  // The build has the map, so the answer below shows that it is held back, not that it is missing.
  expect(JSON.parse(read(`dist${script}.map`))).toHaveProperty('sources')

  const map = await request.get(`${script}.map`)

  expect(map.headers()['content-type']).toContain('text/html')
  expect(await map.text()).not.toContain('"mappings"')
  expect(await (await request.get(script)).text()).not.toContain('sourceMappingURL')
})
