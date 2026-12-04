/**
 * Every table, for the tests and the contract seed to empty before they
 * start. A new table belongs here (a test in migration.e2e-spec.ts checks).
 */
export const TABLES = [
  // Venues (V2.2)
  'VenueNoticeRead',
  'VenueNotice',
  'ClientTeamInvitation',
  'ClientTeamMember',
  'ClientInvitationLink',
  'ClientInvitation',
  'VenueEvent',
  'TemplateObject',
  'TemplateTable',
  'LayoutTemplate',
  'VenueSpace',
  'OrganizationInvitation',
  'OrganizationMember',
  'Organization',
  // Personal events and accounts
  'EmailToken',
  'Notification',
  'MessageSend',
  'Guest',
  'EventTable',
  'VenueObject',
  'UnknownRsvp',
  'RsvpSettings',
  'MessageTemplate',
  'EventInvitation',
  'EventMembership',
  'Event',
  'Session',
  'User',
]
