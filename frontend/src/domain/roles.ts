export const EVENT_ROLES = ['OWNER', 'ADMIN', 'VIEWER'] as const

export type EventRole = (typeof EVENT_ROLES)[number]

/**
 * Roles in a venue-managed event (V2.2, D112–D113). The venue side comes from
 * the user's membership of the venue organization; the client side from the
 * event's client team. They exist only in venue-managed events; a personal
 * event keeps the roles above.
 */
export const VENUE_EVENT_ROLES = [
  'VENUE_OWNER',
  'VENUE_MANAGER',
  'CLIENT_LEAD',
  'CLIENT_EDITOR',
  'CLIENT_VIEWER',
] as const

export type VenueEventRole = (typeof VENUE_EVENT_ROLES)[number]

/**
 * A Super User's place in an event they're not a member of (D128): an
 * Owner's powers over the event, without its guests' personal details. On an
 * event they're a member of, they hold their own role instead.
 */
export type SystemEventRole = 'SUPER_USER'

/** Any role a user can hold in an event, personal or venue-managed. */
export type AnyEventRole = EventRole | VenueEventRole | SystemEventRole

/** The venue's side of a venue-managed event (D112). */
export function isVenueSide(role: AnyEventRole | null): boolean {
  return role === 'VENUE_OWNER' || role === 'VENUE_MANAGER'
}

/**
 * Whether the role sees guests' personal details: phone numbers, answers
 * from unknown phones and the messages sent. The venue never does (D111,
 * D120), nor a Super User on someone else's event (D128).
 */
export function seesPersonalDetails(role: AnyEventRole | null): boolean {
  return role !== null && !isVenueSide(role) && role !== 'SUPER_USER'
}

/** The client's side of a venue-managed event (D113). */
export function isClientSide(role: AnyEventRole | null): boolean {
  return (
    role === 'CLIENT_LEAD' ||
    role === 'CLIENT_EDITOR' ||
    role === 'CLIENT_VIEWER'
  )
}
