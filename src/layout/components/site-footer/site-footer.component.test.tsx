import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SiteFooter } from '@/layout/components/site-footer/site-footer.component'
import { SECTION_IDS } from '@/shared/constants/sections.constants'
import { renderWithProviders } from '@/test/render.utils'

describe('SiteFooter', () => {
  it('shows the report actions, then a last row with GitHub, disclaimer, build line and the way back to the top', () => {
    renderWithProviders(<SiteFooter />)
    const footer = screen.getByRole('contentinfo')
    const bottom = screen.getByTestId('footer-bottom')

    expect(within(footer).getByRole('button', { name: 'Download report' })).toBeInTheDocument()
    expect(within(footer).getByRole('button', { name: 'Copy my report' })).toBeInTheDocument()
    expect(footer.lastElementChild).toBe(bottom)
    expect(within(bottom).getByTestId('build-line')).toBeInTheDocument()
    expect(within(bottom).getByRole('button', { name: 'Disclaimer' })).toBeInTheDocument()
    expect(within(bottom).getByRole('button', { name: 'Back to top' })).toBeInTheDocument()
  })

  it('links every section, in columns that name what they hold', () => {
    renderWithProviders(<SiteFooter />)
    const nav = screen.getByRole('navigation', { name: 'All sections' })

    const targets = within(nav)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
    expect(targets.toSorted()).toEqual(
      Object.values(SECTION_IDS)
        .map((id) => `#${id}`)
        .toSorted(),
    )
    expect(within(nav).getByRole('list', { name: 'Your browser' }).children).toHaveLength(5)
    expect(within(nav).getByRole('list', { name: 'What it means' }).children).toHaveLength(3)
    expect(within(nav).getByRole('list', { name: 'Background' }).children).toHaveLength(2)
  })

  it('links the source code on GitHub with words beside the mark, opened safely in a new tab', () => {
    renderWithProviders(<SiteFooter />)

    const link = screen.getByRole('link', { name: 'Source code on GitHub' })
    expect(link).toHaveAttribute('href', 'https://github.com/AlexisRoe/minerva-fingerprint-me')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link.querySelector('svg')).toHaveAttribute('fill', 'currentColor')
  })

  it('has one primary button only: the download', () => {
    renderWithProviders(<SiteFooter />)

    const primary = screen.getAllByRole('button').filter((button) => button.dataset.variant === 'primary')
    expect(primary.map((button) => button.textContent)).toEqual(['Download report'])
  })

  it('keeps the notes in the closed disclaimer, not on the page', () => {
    renderWithProviders(<SiteFooter />)

    expect(screen.queryByText(/Nothing about you is stored/)).not.toBeInTheDocument()
  })

  it('shows which build is served: build date, commit in parentheses and version', () => {
    renderWithProviders(<SiteFooter />)

    expect(screen.getByTestId('build-line')).toHaveTextContent(/^Built 2026-01-01 00:00 UTC \(0000000\) · v0\.0\.0-test$/)
  })

  it("links the build's commit to its page on GitHub, opened safely in a new tab", () => {
    renderWithProviders(<SiteFooter />)

    const link = screen.getByRole('link', { name: '0000000' })
    expect(link).toHaveAttribute('href', 'https://github.com/AlexisRoe/minerva-fingerprint-me/commit/0000000')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('is translated, the build line included', () => {
    renderWithProviders(<SiteFooter />, { language: 'de' })

    expect(screen.getByRole('contentinfo')).toHaveTextContent('Gebaut am 2026-01-01 00:00 UTC (0000000) · v0.0.0-test')
    expect(screen.getByRole('button', { name: 'Bericht herunterladen' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bericht kopieren' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nach oben' })).toBeInTheDocument()
  })
})
