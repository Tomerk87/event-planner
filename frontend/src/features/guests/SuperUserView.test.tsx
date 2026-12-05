import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  createTestServices,
  DEMO_EVENTS,
  renderApp,
  TEST_NOW,
} from '../../test/renderApp.tsx'
import { superUserPersistence } from '../../test/superUser.ts'

/** A Super User on an event they're not a member of (D128). */
function superUserServices() {
  return createTestServices({
    persistence: superUserPersistence(TEST_NOW, undefined, [
      DEMO_EVENTS.viewer,
    ]),
  })
}

describe('a Super User on someone else’s event (D128)', () => {
  it('sees the guests without phones, with a note saying why', async () => {
    const services = superUserServices()
    const guests = await services.guests.list(DEMO_EVENTS.viewer)
    renderApp(`/events/${DEMO_EVENTS.viewer}/guests`, services)

    expect(
      await screen.findByText('You’re seeing this event as a Super User'),
    ).toBeVisible()
    expect(
      screen.getByText('Phone numbers are hidden from Super Users'),
    ).toBeVisible()
    expect(guests.every((guest) => guest.phone === '')).toBe(true)
    // No column, cell or menu offers a phone or a change to the guests.
    expect(screen.queryByRole('columnheader', { name: /Phone/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add Guest' })).toBeNull()
  })

  it('has no Messages in the event’s menu, and the role is named', async () => {
    renderApp(`/events/${DEMO_EVENTS.viewer}/dashboard`, superUserServices())
    const nav = await screen.findByRole('navigation', {
      name: 'Event navigation',
    })
    await waitFor(() =>
      expect(within(nav).getByRole('link', { name: 'RSVP' })).toBeVisible(),
    )
    expect(within(nav).queryByRole('link', { name: 'Messages' })).toBeNull()
    expect(
      await screen.findByText('Your role in this event: Super User'),
    ).toBeInTheDocument()
  })

  it('finds the Messages page locked by its address', async () => {
    renderApp(`/events/${DEMO_EVENTS.viewer}/messages`, superUserServices())
    expect(await screen.findByText('You cannot open this page')).toBeVisible()
    expect(
      screen.getByText(
        'The messages show who was sent what, which stays with the event’s own team.',
      ),
    ).toBeVisible()
  })
})
