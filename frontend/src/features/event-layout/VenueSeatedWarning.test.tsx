import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Guest } from '../../domain/models.ts'
import { VenueSeatedWarning } from './VenueSeatedWarning.tsx'

const guest = (fields: Partial<Guest>): Guest => ({
  id: 'g1',
  eventId: 'e',
  firstName: 'Noa',
  lastName: 'Ben',
  invitationName: null,
  phone: '',
  normalizedPhone: '',
  allowedAttendees: 2,
  confirmedAttendees: 2,
  rsvpStatus: 'APPROVED',
  invitationSentCount: 1,
  lastInvitationSentAt: null,
  lastRsvpResponseAt: null,
  tableId: 't',
  group: null,
  deleted: false,
  ...fields,
})

describe('the venue’s seated-guests warning (#20)', () => {
  it('names “the client” before one joined, and lists every party', () => {
    const onAcknowledge = vi.fn()
    const onNote = vi.fn()
    render(
      <VenueSeatedWarning
        kind="shrink"
        tableNumber={4}
        parties={[
          guest({}),
          guest({
            id: 'g2',
            firstName: 'Tal',
            confirmedAttendees: null,
            group: 'Work',
          }),
        ]}
        chairsAfter={1}
        clientName={null}
        acknowledged={false}
        onAcknowledge={onAcknowledge}
        note=""
        onNote={onNote}
      />,
    )
    expect(
      screen.getByText(
        'Table 4 will have 2 people on 1 chairs: 1 over capacity.',
      ),
    ).toBeVisible()
    expect(screen.getByText(/until the client moves guests/)).toBeVisible()
    expect(screen.getByText('Work')).toBeVisible()
    expect(screen.getByText('0 people')).toBeVisible()
    fireEvent.click(screen.getByRole('checkbox', { name: /I understand/ }))
    expect(onAcknowledge).toHaveBeenCalledWith(true)
    fireEvent.change(
      screen.getByRole('textbox', { name: /Note to the client/ }),
      {
        target: { value: 'Sorry' },
      },
    )
    expect(onNote).toHaveBeenCalledWith('Sorry')
  })

  it('never shows “over” below zero when deleting', () => {
    render(
      <VenueSeatedWarning
        kind="delete"
        tableNumber={2}
        parties={[guest({})]}
        clientName="Dana Levi"
        acknowledged
        onAcknowledge={() => undefined}
        note="x"
        onNote={() => undefined}
      />,
    )
    expect(
      screen.getByText('Table 2 has 1 guest parties (2 people).'),
    ).toBeVisible()
    expect(screen.getByRole('checkbox', { name: /I understand/ })).toBeChecked()
  })
})
