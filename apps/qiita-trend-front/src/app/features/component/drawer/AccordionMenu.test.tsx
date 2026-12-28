/* eslint testing-library/no-node-access: 0 */
/* vitest/prefer-importing-vitest-globals: 0 */

import { render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import AccordionMenu from '@/app/features/component/drawer/AccordionMenu'

describe('accordion_menu component', () => {
  test('renders without crashing', () => {
    expect.hasAssertions()

    // 基準日が0なので月は-1
    const mockDate = new Date(2023, 10, 28).getTime()
    vi.spyOn(Date, 'now').mockImplementation(() => {
      return mockDate
    })
    render(<AccordionMenu />)

    const yearRegions = screen.getAllByRole('region', { hidden: true })
    const yearButtons = ['2011', '2012', '2023'].map((year) => {
      return screen.getByRole('button', { name: year })
    })

    expect(yearRegions).toHaveLength(13)
    expect(yearButtons).toHaveLength(3)

    const firstYearMonthList = within(yearRegions[0]).getAllByRole('listitem', {
      hidden: true,
    })
    const endYearMonthList = within(
      yearRegions[yearRegions.length - 1],
    ).getAllByRole('listitem', { hidden: true })
    const otherYearMonthList = within(yearRegions[1]).getAllByRole('listitem', {
      hidden: true,
    })

    checkMonthText(9, firstYearMonthList)

    checkMonthText(1, endYearMonthList)

    expect([
      firstYearMonthList.length,
      endYearMonthList.length,
      otherYearMonthList.length,
    ]).toStrictEqual([4, 11, 12])

    checkMonthText(1, otherYearMonthList)
  })

  const checkMonthText = (startIndex = 1, monthList: HTMLElement[]): void => {
    monthList.forEach((month, index) => {
      expect(month).toHaveTextContent(
        new RegExp(`^${(startIndex + index).toString()}月$`),
      )
    })
  }
})
