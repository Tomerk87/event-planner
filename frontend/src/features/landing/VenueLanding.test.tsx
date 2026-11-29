import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createTestServices, renderApp } from '../../test/renderApp.tsx'

const signedOut = { session: 'none' as const }

describe('the landing page with venues (Phase 31, #22 and #24)', () => {
  it('shows the section for venues and its links', async () => {
    renderApp('/', createTestServices({ venues: true }), signedOut)
    expect(
      await screen.findByRole('heading', {
        name: 'Your room, your tables. Your clients handle the guests.',
      }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: /For Venues/ })).toHaveAttribute(
      'href',
      '#for-venues',
    )
    expect(
      screen.getByRole('link', { name: 'See Event Planner for venues' }),
    ).toHaveAttribute('href', '#for-venues')
    expect(
      screen.getByRole('heading', { name: 'Clear roles on every event' }),
    ).toBeVisible()
  })

  it('asks which demo, and opens My Events for an event', async () => {
    const { router } = renderApp(
      '/',
      createTestServices({ venues: true }),
      signedOut,
    )
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Try Demo' }))[0]!,
    )
    const dialog = within(screen.getByRole('dialog', { name: 'Try the Demo' }))
    expect(
      dialog.getByRole('radio', { name: /I’m planning my event/ }),
    ).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(dialog.getByRole('button', { name: 'Start Demo' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/events'))
  })

  it('opens the sample venue for a venue', async () => {
    const { router } = renderApp(
      '/',
      createTestServices({ venues: true }),
      signedOut,
    )
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Try Demo' }))[0]!,
    )
    const dialog = within(screen.getByRole('dialog', { name: 'Try the Demo' }))
    fireEvent.click(dialog.getByRole('radio', { name: /I own a venue/ }))
    fireEvent.click(dialog.getByRole('button', { name: 'Start Demo' }))
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/venues/org-1/events'),
    )
  })

  it('starts as the venue owner when the client view was left on', async () => {
    const services = createTestServices({ venues: true })
    await services.demo!.setViewAs('CLIENT')
    const { router } = renderApp('/', services, signedOut)
    fireEvent.click(
      (
        await screen.findAllByRole('button', { name: 'Try the Venue Demo' })
      )[0]!,
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/venues/org-1/events'),
    )
    expect((await services.demo!.getViewAs())?.view).toBe('SELF')
  })

  it('opens the venue demo straight from the section', async () => {
    const { router } = renderApp(
      '/',
      createTestServices({ venues: true }),
      signedOut,
    )
    fireEvent.click(
      (
        await screen.findAllByRole('button', { name: 'Try the Venue Demo' })
      )[0]!,
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/venues/org-1/events'),
    )
  })

  it('stays as it was without venues: no section, no question', async () => {
    const { router } = renderApp('/', createTestServices(), signedOut)
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Try Demo' }))[0]!,
    )
    expect(screen.queryByRole('dialog', { name: 'Try the Demo' })).toBeNull()
    await waitFor(() => expect(router.state.location.pathname).toBe('/events'))
    expect(screen.queryByText(/For Venues/)).toBeNull()
  })

  it('finds nothing at /venues without venues', async () => {
    renderApp('/venues', createTestServices())
    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeVisible()
  })
})
