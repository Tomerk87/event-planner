import type { Limits } from '../../domain/limits.ts'
import type { SignInInput, SignUpInput } from '../../domain/accounts.ts'
import type { EventInput } from '../../domain/events.ts'
import type {
  GuestExportLabels,
  SeatingExportColumn,
} from '../../domain/exports.ts'
import type { GuestInput } from '../../domain/guests.ts'
import type { LayoutInput } from '../../domain/layout.ts'
import type { MessageValues } from '../../domain/messages.ts'
import type { Country } from '../../domain/phone.ts'
import type {
  ActivityEntry,
  DashboardMetrics,
  DashboardWarnings,
} from '../../domain/metrics.ts'
import type {
  AccountNotification,
  Event,
  EventInvitation,
  EventLayout,
  EventTable,
  Guest,
  Id,
  IsoDateTime,
  MessageSend,
  MessageTemplate,
  RsvpLanguage,
  RsvpResponse,
  RsvpSettings,
  RsvpStatus,
  UnknownRsvp,
  User,
} from '../../domain/models.ts'
import type { AnyEventRole, EventRole } from '../../domain/roles.ts'
import type { PublicRsvpInput } from '../../domain/rsvp.ts'
import type { TableInput } from '../../domain/seating.ts'
import type {
  LayoutTemplate,
  OrganizationInput,
  SpaceInput,
  ClientLinkState,
  ClientTeamRole,
  TemplateFigures,
  VenueDetailChange,
  VenueEventInput,
  VenueNotice,
  VenueEventStatus,
  VenueMemberInvitation,
  VenueAccessRole,
  VenueMemberRole,
  VenueOrganization,
  VenueSpace,
} from '../../domain/venues.ts'

/**
 * The data operations the application depends on. Pages use these interfaces
 * only; a browser-local mock provider implements them now and an HTTP provider
 * will implement the same interfaces against the backend.
 *
 * Every method returns a Promise and may reject with a `DomainError`.
 */

export interface EventAccessInfo {
  event: Event
  /**
   * The current user's effective role (a Super User counts as Owner). In a
   * venue-managed event, a venue or client role (D112, D113).
   */
  role: AnyEventRole
  isPast: boolean
  /**
   * Who manages the event, for a venue-managed one. Absent or null for a
   * personal event (the server has only personal events until Phase 33+).
   */
  venue?: EventVenueInfo | null
}

/** The venue behind a venue-managed event, as its event pages show it. */
export interface EventVenueInfo {
  organizationId: Id
  name: string
  contactEmail: string | null
  contactPhone: string | null
  space: { id: Id; name: string }
  status: VenueEventStatus
  /** The client lead's name once they joined, else null. */
  clientName: string | null
}

export interface EventSummary extends EventAccessInfo {
  confirmedAttendees: number
}

export interface SessionService {
  getCurrentUser(): Promise<User>
  /**
   * Whether the account proved its email (D89). Always true in the demo and
   * while the server sends no email (D88).
   */
  getEmailVerified(): Promise<boolean>
  /** Emails the verification link again; real accounts with email on only. */
  resendVerification(): Promise<void>
}

export interface EventsService {
  /** Events the current user can access, soonest first. */
  list(): Promise<EventSummary[]>
  get(eventId: Id): Promise<EventAccessInfo>
  /** Creates an event; the creator becomes its Owner. */
  create(input: EventInput): Promise<Event>
  update(eventId: Id, input: EventInput): Promise<Event>
  /**
   * Creates a new event from an existing one: its details, RSVP settings,
   * message template and tables. Guests, responses, sent messages and other
   * members are not copied. The user duplicating becomes the copy's Owner.
   */
  duplicate(eventId: Id, input: DuplicateEventInput): Promise<Event>
  /** Permanently deletes the event and everything that belongs to it. */
  remove(eventId: Id): Promise<void>
}

export interface DuplicateEventInput {
  name: string
  startsAt: IsoDateTime
}

export interface GuestRsvpInput {
  status: RsvpStatus
  attendees: number | null
}

export interface GuestsService {
  /** Active guests only. */
  list(eventId: Id): Promise<Guest[]>
  /** Adds a guest, or restores a soft-deleted one with the same phone. */
  create(eventId: Id, input: GuestInput): Promise<Guest>
  update(eventId: Id, guestId: Id, input: GuestInput): Promise<Guest>
  /** Soft-deletes. */
  remove(eventId: Id, guestId: Id): Promise<void>
  /** Organizer's manual RSVP edit; same rules as the public form. */
  setRsvp(eventId: Id, guestId: Id, input: GuestRsvpInput): Promise<Guest>
  assignTable(eventId: Id, guestId: Id, tableId: Id | null): Promise<Guest>
  /** Soft-deletes several guests at once; all of them or none. */
  removeMany(eventId: Id, guestIds: readonly Id[]): Promise<void>
  /** Moves the guests to one group, replacing any group they had; `null` clears it. */
  setGroup(
    eventId: Id,
    guestIds: readonly Id[],
    group: string | null,
  ): Promise<void>
  /**
   * Adds many guests at once, with the same rules as `create`. If any entry
   * is invalid nothing is saved.
   */
  importMany(eventId: Id, inputs: readonly GuestInput[]): Promise<ImportOutcome>
}

export interface ImportOutcome {
  /** Guests added as new records. */
  created: number
  /** Soft-deleted guests brought back because their phone was imported. */
  restored: number
}

export interface UnknownGuestsService {
  /** Responses awaiting review, newest first. */
  list(eventId: Id): Promise<UnknownRsvp[]>
  /** Responses an organizer rejected, most recently rejected first. */
  listRejected(eventId: Id): Promise<UnknownRsvp[]>
  /** Adds the responder as a known guest, keeping their response. */
  convertToGuest(
    eventId: Id,
    unknownId: Id,
    input: Omit<GuestInput, 'phone'>,
  ): Promise<Guest>
  /** Applies the response to an existing guest and removes the unknown record. */
  mergeIntoGuest(eventId: Id, unknownId: Id, guestId: Id): Promise<Guest>
  /** Moves the response out of the review list; it is kept and can be restored. */
  reject(eventId: Id, unknownId: Id): Promise<void>
  /** Returns a rejected response to the review list. */
  restore(eventId: Id, unknownId: Id): Promise<UnknownRsvp>
}

/**
 * Choices about how the application looks to this person, kept apart from
 * any event's data.
 */
export interface PreferencesService {
  /** Ids of the Guests table columns to show; null when never chosen. */
  getGuestColumns(): Promise<string[] | null>
  setGuestColumns(columns: readonly string[]): Promise<void>
  /** Whether the desktop side menu is reduced to its icons. */
  getSidebarCollapsed(): Promise<boolean>
  setSidebarCollapsed(collapsed: boolean): Promise<void>
}

export type RsvpSettingsInput = Omit<RsvpSettings, 'eventId'>

/** What the public RSVP page needs. Contains no guest records. */
export interface PublicRsvpView {
  title: string
  startsAt: IsoDateTime
  timeZone: string
  location: string | null
  language: RsvpLanguage
  /** How the phone field reads a number without a country code (D103). */
  country: Country
  isClosed: boolean
  maxSelectableAttendees: number
  settings: RsvpSettingsInput
}

/** Deliberately does not say whether the phone matched a known guest. */
export interface PublicRsvpResult {
  status: RsvpResponse
  confirmedAttendees: number | null
}

export interface RsvpService {
  getSettings(eventId: Id): Promise<RsvpSettings>
  updateSettings(eventId: Id, input: RsvpSettingsInput): Promise<RsvpSettings>
  getPublicEvent(rsvpSlug: string): Promise<PublicRsvpView>
  submit(rsvpSlug: string, input: PublicRsvpInput): Promise<PublicRsvpResult>
}

export interface SendResult {
  guest: Guest
  send: MessageSend
  /** The WhatsApp link of this send: the guest's number and the message. */
  launchUrl: string
}

/** The saved template filled in for one guest, and the link that sends it. */
export interface MessagePreview {
  message: string
  launchUrl: string
}

/** A recorded send with the guest it went to, as the guest is now. */
export interface SentMessage extends MessageSend {
  guestName: string
  phone: string
  /** False once the guest has been deleted; such a guest cannot be sent to. */
  guestActive: boolean
}

export interface MessagesService {
  getTemplate(eventId: Id): Promise<MessageTemplate>
  /** Refuses an empty template and one longer than the limit. */
  updateTemplate(eventId: Id, body: string): Promise<MessageTemplate>
  /** The template a new event starts with, in the event's RSVP language. */
  getDefaultTemplate(eventId: Id): Promise<string>
  /**
   * What each variable stands for, for one guest; with no guest, for a
   * made-up one, so a message can be previewed before any guest exists.
   */
  getValues(eventId: Id, guestId: Id | null): Promise<MessageValues>
  /** The saved template filled in for one guest, ready to send. */
  preview(eventId: Id, guestId: Id): Promise<MessagePreview>
  /** Records one initiated send and increments the guest's counter. */
  send(eventId: Id, guestId: Id): Promise<SendResult>
  /** Newest first. */
  listSends(eventId: Id): Promise<SentMessage[]>
}

export interface TableWithOccupancy {
  table: EventTable
  /** Confirmed attendees seated at the table. */
  assigned: number
  /** Negative when the table is over capacity. */
  available: number
}

/**
 * How the venue changes the room under the client's seated guests (D114,
 * D122): it says it understood, and may add a word for the client.
 */
export interface TableChangeOptions {
  acknowledgeSeated?: boolean
  note?: string | null
}

export interface TablesService {
  list(eventId: Id): Promise<TableWithOccupancy[]>
  create(eventId: Id, input: TableInput): Promise<EventTable>
  /**
   * In a venue event, chairs below the people seated need
   * `acknowledgeSeated`: the guests stay, the table goes over capacity and
   * the client is told to act (D122).
   */
  update(
    eventId: Id,
    tableId: Id,
    input: TableInput,
    options?: TableChangeOptions,
  ): Promise<EventTable>
  /**
   * Deletes the table and unassigns its guests; guests are never deleted.
   * In a venue event, a table with guests needs `acknowledgeSeated`, and the
   * client is told to seat them again (D114).
   */
  remove(eventId: Id, tableId: Id, options?: TableChangeOptions): Promise<void>
}

/** The event's floor plan (D100). */
export interface LayoutService {
  /** An event never laid out has an empty plan, at version 0. */
  get(eventId: Id): Promise<EventLayout>
  /**
   * Saves the whole plan. Refuses with LAYOUT_CHANGED when it was saved
   * since `input.version`. The floor picture is kept by its own address.
   */
  save(eventId: Id, input: LayoutInput): Promise<EventLayout>
}

export interface Member {
  user: User
  role: EventRole
  isCurrentUser: boolean
}

export interface EventAccessList {
  members: Member[]
  /** Access offered to emails that have no account yet. */
  invitations: EventInvitation[]
}

/** What an invite produced: a member at once, or a pending invitation. */
export type InviteResult =
  | { kind: 'member'; member: Member }
  | { kind: 'invitation'; invitation: EventInvitation }

export interface PermissionsService {
  list(eventId: Id): Promise<EventAccessList>
  /**
   * Gives access by email. An email with an account becomes a member at
   * once; any other is kept as a pending invitation until it signs up.
   * Accounts are never listed or searched, so no directory is exposed.
   */
  invite(eventId: Id, email: string, role: EventRole): Promise<InviteResult>
  changeRole(eventId: Id, userId: Id, role: EventRole): Promise<Member>
  revoke(eventId: Id, userId: Id): Promise<void>
  changeInvitationRole(
    eventId: Id,
    invitationId: Id,
    role: EventRole,
  ): Promise<EventInvitation>
  cancelInvitation(eventId: Id, invitationId: Id): Promise<void>
  /** Emails a pending invitation again; real accounts with email on only (D90). */
  resendInvitation(eventId: Id, invitationId: Id): Promise<void>
}

export type ActivityItem = ActivityEntry & { guestName: string }

export interface Dashboard {
  metrics: DashboardMetrics
  warnings: DashboardWarnings
  recentActivity: ActivityItem[]
}

export interface DashboardService {
  get(eventId: Id): Promise<Dashboard>
}

/**
 * A role the demo can simulate. Super User is internal and is never offered
 * to visitors; a real account is made one on the server (`npm run super-user`).
 */
export type DemoRole = EventRole

/** The demo user themself, or the client of a shared event (#23). */
export type DemoView = 'SELF' | 'CLIENT'

export interface DemoViewAs {
  view: DemoView
  self: { name: string; venueName: string }
  client: { name: string; eventId: Id; eventName: string }
}

/**
 * Controls that exist only in Demo Mode. A simulated role changes what the
 * local demo allows; it is never sent anywhere and confers no real access.
 */
export interface DemoControl {
  /** The simulated role, or null when the user's own memberships apply. */
  getRole(): Promise<DemoRole | null>
  setRole(role: DemoRole | null): Promise<void>
  /**
   * Who the venue demo shows (#23, Phase 29b): the demo user, who owns a
   * venue, or the client lead of its first shared event. Null when the demo
   * has no venues.
   */
  getViewAs(): Promise<DemoViewAs | null>
  setViewAs(view: DemoView): Promise<void>
  /** Discards all changes and restores the initial generated dataset. */
  reset(): Promise<void>
  /** When the demo ends at the latest (D99); null when unknown. */
  getEndsAt(): Promise<IsoDateTime | null>
  /**
   * True once after stored demo data was discarded because it came from an
   * older dataset version or could not be read.
   */
  consumeRegeneratedNotice(): boolean
}

/**
 * Who is using the application: a visitor exploring the demo, or a signed-in
 * account. The two never share data.
 */
/** What the server offers (D88). */
export interface ServerFeatures {
  /** Whether emails are really sent. */
  email: boolean
  /** The limits the server applies, from its settings (D110). */
  limits: Limits
  /**
   * Whether the server offers venues (V2.2, `VENUES_ENABLED`). Absent from a
   * server older than Phase 33; read as off.
   */
  venues?: boolean
}

/**
 * The emails of real accounts (D88): links that work without a session.
 * The demo has no email; there, `getFeatures` says email is off.
 */
export interface AccountEmailService {
  getFeatures(): Promise<ServerFeatures>
  /** Answers the same whether or not the email has an account. */
  forgotPassword(email: string): Promise<void>
  /** Sets a new password; every session of the account ends. */
  resetPassword(token: string, password: string): Promise<void>
  verifyEmail(token: string): Promise<void>
}

/** The email settings of the server, without any secret (D91). */
/** A version of one side of the product (D107). */
export interface AppVersion {
  /** MAJOR.MINOR, such as "1.4". */
  version: string
  /** The commit it was built from; null in development. */
  commit: string | null
}

export interface EmailStatus {
  mode: 'off' | 'smtp'
  host: string | null
  port: number | null
  from: string
  authenticated: boolean
}

export interface NotificationList {
  /** The most recent notices, newest first. */
  items: AccountNotification[]
  /** Unread notices, including any beyond the listed ones. */
  unread: number
}

/** The signed-in account's notices, under the bell (D95). */
export interface NotificationsService {
  list(): Promise<NotificationList>
  /** Marks one notice read, or every notice when no id is given. */
  markRead(id?: Id): Promise<void>
}

/** The server's own settings, for a Super User; read-only (D91). */
export interface SystemService {
  /** The server's own version (D107); the demo has none. */
  getVersion(): Promise<AppVersion>
  getEmailStatus(): Promise<EmailStatus>
  /** Sends a test email to the Super User; `sent` is false while email is off. */
  sendTestEmail(): Promise<{ sent: boolean }>
}

export type Session =
  { workspace: 'demo' } | { workspace: 'account'; userId: Id }

export interface AuthService {
  /** The session remembered from an earlier visit, if any. */
  getSession(): Promise<Session | null>
  signUp(input: SignUpInput): Promise<Session>
  signIn(input: SignInInput): Promise<Session>
  /** Opens the demo; needs no account. */
  enterDemo(): Promise<Session>
  signOut(): Promise<void>
}

export type FileFormat = 'csv' | 'xlsx'

/** How an exported file is written: format, sheet name and reading direction. */
export interface SpreadsheetOptions {
  format: FileFormat
  sheetName: string
  rightToLeft: boolean
}

export interface GuestExportRequest extends SpreadsheetOptions {
  /** The guests to include, in any order; they are listed by name. */
  guestIds: readonly Id[]
  /** Headings and status names in the person's interface language. */
  labels: GuestExportLabels
}

export interface SeatingExportRequest extends SpreadsheetOptions {
  /** Headings in the person's interface language. */
  headings: Record<SeatingExportColumn, string>
  /** Only these tables; every table when left out. */
  tableIds?: readonly Id[]
}

/**
 * Guest and seating files. The demo reads and writes them in the browser;
 * the real application on the server (decision D83).
 */
export interface FilesService {
  /**
   * Reads a CSV or Excel file into rows of text for the import dialog.
   * Nothing is saved; the chosen rows go to `guests.importMany`.
   */
  readGuestFile(eventId: Id, file: File): Promise<string[][]>
  /** The guests as a file, with every field. */
  exportGuests(eventId: Id, request: GuestExportRequest): Promise<Blob>
  /** The seating list as a file: one row per seated party, in table order. */
  exportSeating(eventId: Id, request: SeatingExportRequest): Promise<Blob>
}

/** The public RSVP page: reachable with the link alone, by anyone. */
export type PublicRsvpService = Pick<RsvpService, 'getPublicEvent' | 'submit'>

/** Everything the application needs from its data provider. */
export interface Backend {
  /** Whether this deployment offers the public demo (`VITE_DEMO_ENABLED`). */
  demoAvailable: boolean
  /**
   * Whether this deployment has real accounts on the server
   * (`VITE_ACCOUNTS_ENABLED`); false on a demo-only site (D102).
   */
  accountsAvailable: boolean
  /** Whether the demo has the venues of V2.2 (`VITE_VENUES_ENABLED`). */
  venuesAvailable: boolean
  auth: AuthService
  accountEmail: AccountEmailService
  /** The data operations available to a session. */
  servicesFor(session: Session): Services
  publicRsvp: PublicRsvpService
  /**
   * Tells when data changed outside this page, so what is shown can be
   * reloaded. Returns the function that stops listening.
   */
  onExternalChange(listener: () => void): () => void
  /**
   * Tells when the server no longer accepts the signed-in session (it
   * expired or was revoked), so the application can return to signed out.
   */
  onSessionEnded(listener: () => void): () => void
  /** The demo's time limits (D99); null when this deployment has no demo. */
  demoTime: DemoTime | null
  /**
   * Puts in force the limits of a session's side (D110): the demo's _DEMO
   * settings, or the server's settings for an account. Done before its pages
   * show; with no session, the limits stay as they are.
   */
  applyLimits(session: Session | null): Promise<void>
}

/** Why a demo ended on its own (D99). */
export type DemoEndReason = 'lifetime' | 'idle'

/**
 * A demo lasts three days from Try Demo, or until twelve hours pass with no
 * activity (D99). The application asks while the demo is open.
 */
export interface DemoTime {
  /**
   * Ends the open demo, clearing its data, if its time is up, also when
   * another tab ended it. Returns why, or null while it goes on.
   */
  check(): DemoEndReason | null
  /** The visitor did something in the demo. */
  noteActivity(): void
  /** Why the demo ended when the application started, told once. */
  consumeEndedAtStart(): DemoEndReason | null
}

/** A venue the user belongs to, with their role in it (D112). */
export interface VenueWorkspace {
  organization: VenueOrganization
  /** SUPER_USER on a venue a Super User only looks at (D128). */
  role: VenueAccessRole
}

/** One event of a venue, as its My Events page shows it (D115). */
export interface VenueEventSummary {
  event: Event
  space: Pick<VenueSpace, 'id' | 'name'>
  status: VenueEventStatus
  /** The invited client, accepted or not; null before anyone is invited. */
  client: { name: string; email: string } | null
  invitationSentAt: IsoDateTime | null
  /** When the invitation stops (or stopped) being accepted. */
  invitationExpiresAt: IsoDateTime | null
  confirmedAttendees: number
  isPast: boolean
}

/** A space on My Spaces (mockup #3). */
export interface SpaceSummary {
  space: VenueSpace
  /** Its layout templates that are not archived. */
  layoutCount: number
  upcomingEventCount: number
  /** The soonest upcoming event in it, if any. */
  nextEvent: Pick<Event, 'id' | 'name' | 'startsAt' | 'timeZone'> | null
}

/** A layout template on its space's page (mockup #5). */
export interface TemplateSummary {
  template: LayoutTemplate
  figures: TemplateFigures
  /** Upcoming events created from it. */
  upcomingEventCount: number
}

/** A template in its editor (mockup #6). */
export interface TemplateDetails {
  template: LayoutTemplate
  space: VenueSpace
  /** Upcoming events created from it; they keep their own copy. */
  upcomingEventCount: number
}

/** A space with its templates and upcoming events (mockup #5). */
export interface SpaceDetails {
  space: VenueSpace
  templates: TemplateSummary[]
  upcomingEvents: (VenueEventSummary & { templateName: string | null })[]
}

/** A member of a venue's team (mockup #7). */
export interface VenueMemberSummary {
  userId: Id
  name: string
  email: string
  role: VenueMemberRole
  since: IsoDateTime | null
  isYou: boolean
}

export interface VenueTeam {
  members: VenueMemberSummary[]
  invitations: VenueMemberInvitation[]
}

/** Someone on the client side of a venue event (mockup #10). */
export interface ClientTeamEntry {
  /** Null for someone invited who has no account yet. */
  name: string | null
  email: string
  role: ClientTeamRole
  /** Joined, or (pending) invited, on this date. */
  since: IsoDateTime
  pending: boolean
}

/** A venue change as the client (or the venue) sees it now (D122). */
export interface VenueNoticeView {
  id: Id
  eventId: Id
  eventName: string
  venueName: string
  kind: VenueNotice['kind']
  severity: 'ACTION' | 'INFO'
  /** Still needs the client: the table doesn't fit, guests lack seats, unread. */
  open: boolean
  read: boolean
  tableId: Id | null
  tableNumber: number | null
  parties: number
  people: number
  /** People still beyond the chairs, for an over-capacity table. */
  overBy: number
  changes: VenueDetailChange[]
  note: string | null
  actorName: string | null
  createdAt: IsoDateTime
}

/** A role the client lead gives (D113): never a second lead. */
export type ClientInviteRole = Exclude<ClientTeamRole, 'CLIENT_LEAD'>

/** The client side's own Permissions page (mockup #15, client). */
export interface ClientTeamView {
  members: (ClientTeamEntry & { isYou: boolean })[]
  venueName: string
  /** The venue's people, shown read-only: names, emails and roles. */
  venueTeam: { name: string; email: string; role: VenueMemberRole }[]
}

/** Who works on a venue event, as the venue sees it (mockup #10). */
export interface VenueEventPeople {
  summary: VenueEventSummary
  venue: VenueOrganization
  client: {
    name: string
    email: string
    sentAt: IsoDateTime
    acceptedAt: IsoDateTime | null
    sentByName: string | null
    timesSent: number
    expiresAt: IsoDateTime
  } | null
  /**
   * The demo sends no email, so it shows the open link instead (D116). The
   * real service never returns it: only the client's inbox has the link.
   */
  demoLinkToken: string | null
  /** The client lead first, then their team; empty before the client joins. */
  clientTeam: ClientTeamEntry[]
  guestCount: number
  venueTeam: VenueMemberSummary[]
}

/** A client invitation link, as whoever opens it sees it (mockup #12). */
export interface ClientInvitationView {
  state: ClientLinkState
  email: string
  expiresAt: IsoDateTime
  event: Pick<Event, 'id' | 'name' | 'startsAt' | 'timeZone' | 'coverImage'>
  venueId: Id
  venueName: string
  space: Pick<VenueSpace, 'name' | 'address'>
  invitedBy: { name: string; email: string } | null
  /** The signed-in account, or null when no one is signed in. */
  signedInAs: { name: string; email: string } | null
  emailMatches: boolean
  /** The signed-in account is the event's client lead. */
  isYours: boolean
}

/**
 * Venues (V2.2, PRD section 20). Only members of a venue reach its data;
 * anything else is "not found", so a venue's existence is not revealed.
 * Changing spaces and events needs a member; the team and the settings need
 * the Owner (D112).
 */
export interface VenuesService {
  /** The venues the current user belongs to, by name. */
  listWorkspaces(): Promise<VenueWorkspace[]>
  getWorkspace(organizationId: Id): Promise<VenueWorkspace>
  /** The venue's own details (Venue Settings, D117); the Owner only. */
  updateOrganization(
    organizationId: Id,
    input: OrganizationInput,
  ): Promise<VenueOrganization>
  /** The venue's spaces, archived ones included, by name. */
  listSpaces(organizationId: Id): Promise<SpaceSummary[]>
  getSpace(organizationId: Id, spaceId: Id): Promise<SpaceDetails>
  createSpace(organizationId: Id, input: SpaceInput): Promise<VenueSpace>
  /** Changes apply to new events; existing events keep their copy (D111). */
  updateSpace(
    organizationId: Id,
    spaceId: Id,
    input: SpaceInput,
  ): Promise<VenueSpace>
  /** Archiving hides a space from new events; it never touches events. */
  setSpaceArchived(
    organizationId: Id,
    spaceId: Id,
    archived: boolean,
  ): Promise<VenueSpace>
  /** A copy of a template in the same space, named as a copy. */
  duplicateTemplate(organizationId: Id, templateId: Id): Promise<LayoutTemplate>
  setTemplateArchived(
    organizationId: Id,
    templateId: Id,
    archived: boolean,
  ): Promise<LayoutTemplate>
  /** A template, its space, and how many upcoming events were made from it. */
  getTemplate(organizationId: Id, templateId: Id): Promise<TemplateDetails>
  /** A new, empty template in a space (Add Layout). */
  createTemplate(
    organizationId: Id,
    spaceId: Id,
    name: string,
  ): Promise<LayoutTemplate>
  renameTemplate(
    organizationId: Id,
    templateId: Id,
    name: string,
  ): Promise<LayoutTemplate>
  /**
   * Saves the template's floor plan as the plan editor gives it. A plan made
   * on an older version is refused (LAYOUT_CHANGED), as for events.
   */
  saveTemplateLayout(
    organizationId: Id,
    templateId: Id,
    input: LayoutInput,
  ): Promise<LayoutTemplate>
  /** Tables are changed one by one, like an event's; the plan places them. */
  addTemplateTable(
    organizationId: Id,
    templateId: Id,
    input: TableInput,
  ): Promise<LayoutTemplate>
  updateTemplateTable(
    organizationId: Id,
    templateId: Id,
    number: number,
    input: TableInput,
  ): Promise<LayoutTemplate>
  removeTemplateTable(
    organizationId: Id,
    templateId: Id,
    number: number,
  ): Promise<LayoutTemplate>
  /** The venue's events: upcoming soonest first, then past most recent first. */
  listEvents(organizationId: Id): Promise<VenueEventSummary[]>
  /**
   * Creates an event in a space from one of its layouts (the wizard, mockup
   * #9). It gets its own copy of the layout and the space's address, time
   * zone and maximum people; no guests (D111). With a client email, the
   * client is invited at once.
   */
  createEvent(organizationId: Id, input: VenueEventInput): Promise<Event>
  /** Who works on a venue event: the client, their team and the venue team. */
  getEventPeople(organizationId: Id, eventId: Id): Promise<VenueEventPeople>
  /**
   * Invites a client, or a different one in place of a client who hasn't
   * joined; the earlier link stops working. Refused once a client joined.
   */
  inviteClient(organizationId: Id, eventId: Id, email: string): Promise<void>
  /** A new seven-day link to the same address; the earlier one stops working. */
  resendClientInvitation(organizationId: Id, eventId: Id): Promise<void>
  /** Withdraws an invitation not yet accepted; the event awaits a client. */
  revokeClientInvitation(organizationId: Id, eventId: Id): Promise<void>
  /** What a link shows to whoever opens it; an unknown token is not found. */
  getClientInvitation(token: string): Promise<ClientInvitationView>
  /** Accepts as the signed-in account, which must have the invited email. */
  acceptClientInvitation(token: string): Promise<void>
  /**
   * The client side's team (#15): read with VIEW_PERMISSIONS, changed by
   * the client lead (MANAGE_PERMISSIONS). An address with an account joins
   * at once; any other waits as invited. The lead can't be changed here.
   */
  getClientTeam(eventId: Id): Promise<ClientTeamView>
  /**
   * The venue's changes (D122): one event's, for either side of it; or,
   * with no event, every one the user's client side should see (the bell).
   */
  listNotices(eventId?: Id): Promise<VenueNoticeView[]>
  /** The client side marks notices read; an action stays until it is done. */
  markNoticesRead(ids: Id[]): Promise<void>
  /** The client closes a removed table's notice by hand ("I've handled it"). */
  handleNotice(eventId: Id, noticeId: Id): Promise<void>
  inviteToClientTeam(
    eventId: Id,
    email: string,
    role: ClientInviteRole,
  ): Promise<void>
  changeClientTeamRole(
    eventId: Id,
    email: string,
    role: ClientInviteRole,
  ): Promise<void>
  removeFromClientTeam(eventId: Id, email: string): Promise<void>
  /**
   * Demo only: the invited client accepts, since the demo has one account.
   * Absent from the real service.
   */
  acceptClientInvitationAsInvitee?: (token: string) => Promise<void>
  /** Members and pending invitations; every member can see them. */
  getTeam(organizationId: Id): Promise<VenueTeam>
  /** Invites someone by email (the Owner only). */
  /**
   * Adds someone to the team: `joined` when an existing account joined at
   * once, otherwise a pending invitation was sent (D90, Phase 35).
   */
  inviteMember(
    organizationId: Id,
    input: { email: string; role: VenueMemberRole },
  ): Promise<{ joined: boolean }>
  changeMemberRole(
    organizationId: Id,
    userId: Id,
    role: VenueMemberRole,
  ): Promise<void>
  removeMember(organizationId: Id, userId: Id): Promise<void>
  resendMemberInvitation(organizationId: Id, email: string): Promise<void>
  cancelMemberInvitation(organizationId: Id, email: string): Promise<void>
}

/** The data operations of one session. */
export interface Services {
  session: SessionService
  events: EventsService
  guests: GuestsService
  unknownGuests: UnknownGuestsService
  rsvp: RsvpService
  messages: MessagesService
  tables: TablesService
  layout: LayoutService
  permissions: PermissionsService
  dashboard: DashboardService
  files: FilesService
  system: SystemService
  notifications: NotificationsService
  preferences: PreferencesService
  /** Present only when the application runs on demo data. */
  demo: DemoControl | null
  /**
   * Venues (V2.2); present only in the demo with `VITE_VENUES_ENABLED`, until
   * the backend has them (D116).
   */
  venues: VenuesService | null
}
