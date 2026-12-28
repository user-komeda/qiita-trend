/* eslint testing-library/no-node-access: 0 */

import { createTheme, ThemeProvider } from '@mui/material/styles'
import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import MobileDrawerMenu from '@/app/features/component/drawer/MobileDrawer'
import useDrawerStore from '@/app/store/drawerStore'

import '@testing-library/jest-dom'

const mobileTheme = createTheme({
  breakpoints: {
    values: {
      xs: 0,
      sm: 2000,
      md: 3000,
      lg: 4000,
      xl: 5000,
    },
  },
})

describe('mobile_drawer_menu component', () => {
  beforeEach(() => {
    const mockDate = new Date(2023, 10, 28).getTime()
    vi.spyOn(Date, 'now').mockImplementation(() => {
      return mockDate
    })
  })

  test('should render MobileDrawerMenu visible', () => {
    expect.hasAssertions()

    useDrawerStore.setState({ isOpen: true })
    const handleDrawerClose = vi.fn<() => void>()
    render(
      <ThemeProvider theme={mobileTheme}>
        <MobileDrawerMenu
          isModalOpen={true}
          handleDrawerClose={handleDrawerClose}
        />
      </ThemeProvider>,
    )
    const drawer = screen.getByRole('dialog')

    expect(drawer).toBeVisible()

    const allListItem = within(drawer).getAllByRole('listitem', {
      hidden: true,
    })

    expect(allListItem).toHaveLength(12 * 11 + 4 + 11)
  })

  test('should render MobileDrawerMenu not visible', () => {
    expect.hasAssertions()

    const handleDrawerClose = vi.fn<() => void>()
    render(
      <ThemeProvider theme={mobileTheme}>
        <MobileDrawerMenu
          isModalOpen={false}
          handleDrawerClose={handleDrawerClose}
        />
      </ThemeProvider>,
    )
    const drawer = screen.getByRole('dialog', { hidden: true })

    expect(drawer).not.toBeVisible()
  })
})
