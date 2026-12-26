import { describe, expect, it } from 'vitest'
import { FOOTER_COLUMNS } from '@/layout/constants/navigation.constants'
import { SECTION_IDS } from '@/shared/constants/sections.constants'

describe('FOOTER_COLUMNS', () => {
  it('links every section of the page exactly once, so a new section needs a link', () => {
    const linked = FOOTER_COLUMNS.flatMap((column) => column.items.map((item) => item.sectionId))

    expect(linked.toSorted()).toEqual(Object.values(SECTION_IDS).toSorted())
  })
})
