import {
  assertEmail,
  findAccountByEmail,
  normalizeEmail,
} from '../../domain/accounts.ts'
import { DomainError } from '../../domain/errors.ts'
import { isEventPast } from '../../domain/eventTime.ts'
import {
  buildGuestExportRows,
  buildGuestExportTable,
  buildSeatingDetailRows,
  buildSeatingExportTable,
  SEATING_EXPORT_COLUMNS_WITHOUT_PHONE,
} from '../../domain/exports.ts'
import {
  assertMaxAttendeesCoversConfirmed,
  assertStartsInFuture,
  validateCoverImage,
  validateEventInput,
} from '../../domain/events.ts'
import {
  addGuest,
  editGuest,
  recordInvitationSent,
  resolveGroup,
  softDeleteGuest,
} from '../../domain/guests.ts'
import { guestFullName } from '../../domain/guestList.ts'
import {
  assertLayoutVersion,
  emptyLayout,
  validateLayoutInput,
} from '../../domain/layout.ts'
import {
  buildWhatsAppUrl,
  renderMessage,
  validateTemplate,
} from '../../domain/messages.ts'
import {
  computeDashboardMetrics,
  computeDashboardWarnings,
  deriveRecentActivity,
} from '../../domain/metrics.ts'
import type {
  AccountNotification,
  Event,
  EventInvitation,
  EventLayout,
  EventTable,
  Guest,
  Id,
  RsvpSettings,
  UnknownRsvp,
  User,
} from '../../domain/models.ts'
import {
  assertCanChangeInvitation,
  assertCanChangeMembership,
  assertRoleCan,
  effectiveRole,
  eventUpdateActions,
  type Actor,
  type EventAction,
} from '../../domain/permissions.ts'
import { formatPhone, normalizePhone } from '../../domain/phone.ts'
import {
  EVENT_ROLES,
  isClientSide,
  isVenueSide,
  type AnyEventRole,
  type EventRole,
  seesPersonalDetails,
} from '../../domain/roles.ts'
import {
  isNoticeOpen,
  noticeSeverity,
  overCapacity,
  validateVenueNote,
  venueEventStatus,
  type VenueDetailChange,
  type VenueNotice,
} from '../../domain/venues.ts'
import {
  applyRsvp,
  answeredLimit,
  resolveRsvp,
  validatePublicRsvpInput,
} from '../../domain/rsvp.ts'
import {
  assertCanAssign,
  tableOccupancy,
  validateTableInput,
} from '../../domain/seating.ts'
import type {
  ClientInviteRole,
  EventAccessInfo,
  VenueNoticeView,
  EventVenueInfo,
  Member,
  MessagePreview,
  Services,
} from '../contracts/index.ts'
import {
  calendarStartOf,
  DEFAULT_IMAGE_FRAMING,
  validateRsvpSettings,
} from '../../domain/rsvpSettings.ts'
import {
  createPreferencesService,
  type StoredPreferences,
} from '../preferences.ts'
import { readSpreadsheet, spreadsheetBlob } from '../spreadsheets.ts'
import { defaultMessageTemplate, defaultRsvpSettings } from './defaults.ts'
import { generateDemoState } from './generator.ts'
import { messageValuesFor, SAMPLE_GUEST } from './messageValues.ts'
import { createMockVenues } from './mockVenues.ts'
import {
  createMemoryPersistence,
  type DemoPersistence,
  type Persistence,
} from './persistence.ts'
import {
  DATASET_VERSION,
  isUsableStoredDemo,
  withInvitations,
  type DemoState,
} from './state.ts'

const RECENT_ACTIVITY_LIMIT = 50

export interface MockOptions {
  persistence: DemoPersistence
  now?: () => Date
  /** Simulated response time of every operation. */
  delayMs?: number
  /** Operations (for example "guests.list") that fail with UNAVAILABLE. */
  failOperations?: ReadonlySet<string>
  /** Origin used to build the public RSVP address in messages. */
  baseUrl?: string
  /**
   * The signed-in account, for a workspace shared by several accounts. The
   * demo has a single built-in user and leaves this out.
   */
  actingUserId?: Id
  /** The data a new workspace starts with; the generated demo by default. */
  seed?: (now: Date) => DemoState
  /** Whether the demo-only controls (simulated role, reset) are offered. */
  demoControls?: boolean
  /** Version stamp of the stored data; the demo dataset's by default. */
  dataVersion?: number
  /** Where display choices are kept; in memory only when left out. */
  preferencesPersistence?: Persistence<StoredPreferences>
  /** Demo Mode's limits (D109); none when left out, as in tests. */
  limits?: DemoLimits
  /** Offer the venues of V2.2 (`VITE_VENUES_ENABLED`); off when left out. */
  venues?: boolean
}

/**
 * What one visitor's demo may hold (D109). Its data lives in the browser,
 * which keeps about 5 MB for a site, so the demo stays well inside that.
 */
export interface DemoLimits {
  events: number
  guestsPerEvent: number
  /** Characters of stored data, pictures included. */
  storedLength: number
}

export const DEMO_LIMITS: DemoLimits = {
  // The sample events and a few of the visitor's own.
  events: 10,
  // As many as the largest event allowed (EVENT_LIMITS.maxAttendees).
  guestsPerEvent: 3000,
  // Browsers keep about 5 million characters for a site.
  storedLength: 4_000_000,
}

interface EventContext {
  event: Event
  actor: Actor
  role: AnyEventRole
  isPast: boolean
}

/**
 * The browser-local data provider behind Demo Mode. It applies the same
 * domain rules the backend will enforce, keeps its data in the visitor's own
 * browser, and has no external effects: nothing is sent, opened or uploaded.
 */
export function createMockServices(options: MockOptions): Services {
  const {
    persistence,
    now = () => new Date(),
    delayMs = 0,
    failOperations = new Set<string>(),
    baseUrl = '',
    actingUserId,
    seed = generateDemoState,
    demoControls = true,
    dataVersion = DATASET_VERSION,
    preferencesPersistence = createMemoryPersistence<StoredPreferences>(),
    limits,
    venues = false,
  } = options

  let regenerated = false
  // Whether this browser has stored the demo at all: with storage blocked
  // (some private windows) the demo still runs, for this visit only.
  let storageWorks = false
  // The length of the stored data, for the storage limit.
  let storedLength = 0
  let state = load()
  // Another tab of this browser saved newer data, such as a guest's RSVP.
  let outdated = false
  persistence.onChange?.(() => {
    outdated = true
  })

  function load(): DemoState {
    const stored = persistence.load()
    if (
      isUsableStoredDemo(stored, {
        requireCurrentUser: actingUserId === undefined,
        version: dataVersion,
      })
    ) {
      // Found in this browser's storage, so storage works here.
      storageWorks = true
      if (limits) {
        storedLength = JSON.stringify(stored).length
      }
      // Data saved before guests had groups reads as guests in no group.
      const found = withInvitations(stored.state)
      return {
        ...found,
        guests: found.guests.map((guest) => ({
          ...guest,
          group: guest.group ?? null,
        })),
        // Steps were renamed Stairs: a change of floor level (2026-10-16).
        layouts: found.layouts.map((layout) => ({
          ...layout,
          objects: layout.objects.map((object) =>
            (object.kind as string) === 'STEPS'
              ? { ...object, kind: 'STAIRS' as const }
              : object,
          ),
        })),
        // Settings saved before the calendar entry had its own date and time.
        // Settings saved before the picture could be zoomed and moved show
        // it as before: not enlarged, centred.
        // Super User was once a simulated role; it is internal now, so a
        // demo saved with it goes back to the user's own role.
        demoRole: EVENT_ROLES.includes(found.demoRole as EventRole)
          ? found.demoRole
          : null,
        rsvpSettings: found.rsvpSettings.map((stored) => {
          const settings = { ...DEFAULT_IMAGE_FRAMING, ...stored }
          const event = found.events.find(
            (candidate) => candidate.id === settings.eventId,
          )
          return settings.calendar.date !== undefined || !event
            ? settings
            : {
                ...settings,
                calendar: { ...calendarStartOf(event), ...settings.calendar },
              }
        }),
      }
    }
    // Nothing stored is a first visit; anything else is stale or damaged data.
    regenerated = stored !== null
    return save(seed(now()))
  }

  /** Stores the data; false when the browser refused it. */
  function store(next: DemoState): boolean {
    const stored = persistence.save({ version: dataVersion, state: next })
    if (stored) {
      storageWorks = true
      if (limits) {
        storedLength = JSON.stringify({
          version: dataVersion,
          state: next,
        }).length
      }
    }
    return stored
  }

  function save(next: DemoState): DemoState {
    store(next)
    return next
  }

  /**
   * Refuses a change that would take the demo past its limits (D109). Only
   * growth is refused, so deleting always works, whatever the demo holds.
   */
  function assertWithinLimits(next: DemoState): void {
    if (!limits) {
      return
    }
    // A venue's sample events do not use up the visitor's own (V2.2).
    const personalCount = (data: DemoState) => {
      const managed = new Set(
        (data.venueEvents ?? []).map((venueEvent) => venueEvent.eventId),
      )
      return data.events.filter((event) => !managed.has(event.id)).length
    }
    if (
      personalCount(next) > limits.events &&
      personalCount(next) > personalCount(state)
    ) {
      throw new DomainError('DEMO_EVENT_LIMIT', { max: limits.events })
    }
    const guestsIn = (data: DemoState, eventId: Id) =>
      data.guests.filter((guest) => guest.eventId === eventId && !guest.deleted)
        .length
    for (const event of next.events) {
      const count = guestsIn(next, event.id)
      if (count > limits.guestsPerEvent && count > guestsIn(state, event.id)) {
        throw new DomainError('DEMO_GUEST_LIMIT', {
          max: limits.guestsPerEvent,
        })
      }
    }
    const length = JSON.stringify({ version: dataVersion, state: next }).length
    if (length > limits.storedLength && length > storedLength) {
      throw new DomainError('DEMO_STORAGE_FULL')
    }
  }

  /**
   * The demo's notices (D95), worked out from its data: access to each
   * event the visitor does not own, and answers from unknown phones waiting
   * on the events they manage. A newer unknown answer makes a new notice.
   */
  function demoNotifications(): AccountNotification[] {
    const userId = currentUserId()
    const read = new Set(state.readNotifications ?? [])
    const items: AccountNotification[] = []
    for (const membership of state.memberships) {
      const event = state.events.find(
        (candidate) => candidate.id === membership.eventId,
      )
      if (membership.userId !== userId || !event) {
        continue
      }
      if (membership.role !== 'OWNER') {
        const owner = state.memberships.find(
          (other) => other.eventId === event.id && other.role === 'OWNER',
        )
        const id = `notice-access-${event.id}`
        // Access came well before the event; the demo has no record of when.
        const given = Math.min(
          now().getTime(),
          new Date(event.startsAt).getTime() - 60 * 24 * 60 * 60 * 1000,
        )
        items.push({
          id,
          kind: 'ACCESS_GRANTED',
          eventId: event.id,
          eventName: event.name,
          actorName:
            state.users.find((user) => user.id === owner?.userId)?.name ?? null,
          role: membership.role,
          createdAt: new Date(given).toISOString(),
          read: read.has(id),
        })
      }
      const waiting = state.unknownRsvps
        .filter(
          (answer) => answer.eventId === event.id && answer.rejectedAt === null,
        )
        .map((answer) => answer.submittedAt)
        .sort()
      const latest = waiting.at(-1)
      if (membership.role !== 'VIEWER' && latest) {
        const id = `notice-unknown-${event.id}-${latest}`
        items.push({
          id,
          kind: 'UNKNOWN_RSVP',
          eventId: event.id,
          eventName: event.name,
          actorName: null,
          role: null,
          createdAt: latest,
          read: read.has(id),
        })
      }
    }
    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  /**
   * Keeps a change. A change the browser refuses to store is refused here
   * too, so the visitor is told at once instead of losing it on the next
   * visit (D109).
   */
  function commit(next: DemoState): void {
    assertWithinLimits(next)
    if (!store(next) && storageWorks) {
      throw new DomainError('DEMO_STORAGE_FULL')
    }
    state = next
  }

  function isVenueManaged(eventId: Id): boolean {
    return (state.venueEvents ?? []).some(
      (venueEvent) => venueEvent.eventId === eventId,
    )
  }

  function newId(prefix: string): Id {
    const id = `${prefix}-n${state.nextId}`
    state = { ...state, nextId: state.nextId + 1 }
    return id
  }

  async function run<Result>(
    operation: string,
    action: () => Result | Promise<Result>,
  ): Promise<Result> {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    } else {
      await Promise.resolve()
    }
    if (failOperations.has(operation)) {
      throw new DomainError('UNAVAILABLE', { operation })
    }
    if (outdated) {
      outdated = false
      state = load()
    }
    return action()
  }

  function notFound(entity: string): never {
    throw new DomainError('NOT_FOUND', { entity })
  }

  function currentUserId(): Id {
    return (
      actingUserId ??
      (state.viewAsClient ? demoClient()?.userId : undefined) ??
      state.currentUserId
    )
  }

  /**
   * The client the venue demo can switch to (#23): the lead of the first
   * shared event of the first venue the demo user belongs to.
   */
  function demoClient():
    { userId: Id; name: string; eventId: Id; eventName: string } | undefined {
    const venueIds = (state.venueMembers ?? [])
      .filter((member) => member.userId === state.currentUserId)
      .map((member) => member.organizationId)
    for (const venueEvent of state.venueEvents ?? []) {
      if (!venueIds.includes(venueEvent.organizationId)) {
        continue
      }
      const lead = state.clientTeam?.find(
        (member) =>
          member.eventId === venueEvent.eventId &&
          member.role === 'CLIENT_LEAD',
      )
      const user = state.users.find(
        (candidate) => candidate.id === lead?.userId,
      )
      const event = state.events.find(
        (candidate) => candidate.id === venueEvent.eventId,
      )
      if (user && event && !isEventPast(event, now())) {
        return {
          userId: user.id,
          name: user.name,
          eventId: event.id,
          eventName: event.name,
        }
      }
    }
    return undefined
  }

  function currentUser(): User {
    const id = currentUserId()
    return state.users.find((user) => user.id === id) ?? notFound('user')
  }

  /**
   * Who is acting on an event. A simulated demo role replaces the user's own
   * role only on events they can already reach.
   */
  function actorFor(eventId: Id): Actor {
    const user = currentUser()
    const membership = state.memberships.find(
      (candidate) =>
        candidate.eventId === eventId && candidate.userId === user.id,
    )
    const base: Actor = {
      userId: user.id,
      isSuperUser: user.isSuperUser,
      role: membership?.role ?? null,
    }
    if (state.demoRole !== null && effectiveRole(base) !== null) {
      return { ...base, isSuperUser: false, role: state.demoRole }
    }
    return base
  }

  /**
   * A venue-managed event's role comes from the venue's team or the client's
   * team (D112, D113), never from the personal memberships or the demo's
   * role switcher.
   */
  function venueRoleFor(eventId: Id): AnyEventRole | null | undefined {
    const venueEvent = state.venueEvents?.find(
      (candidate) => candidate.eventId === eventId,
    )
    if (!venueEvent) {
      return undefined
    }
    const userId = currentUserId()
    const member = state.venueMembers?.find(
      (candidate) =>
        candidate.organizationId === venueEvent.organizationId &&
        candidate.userId === userId,
    )
    const client = state.clientTeam?.find(
      (candidate) =>
        candidate.eventId === eventId && candidate.userId === userId,
    )
    return member?.role ?? client?.role ?? null
  }

  /** Looks up an event the user can reach; anything else is "not found". */
  function contextFor(eventId: Id): EventContext {
    const event = state.events.find((candidate) => candidate.id === eventId)
    if (!event) {
      return notFound('event')
    }
    const actor = actorFor(eventId)
    const venueRole = venueRoleFor(eventId)
    const role = venueRole === undefined ? effectiveRole(actor) : venueRole
    if (role === null) {
      return notFound('event')
    }
    return { event, actor, role, isPast: isEventPast(event, now()) }
  }

  function authorize(eventId: Id, action: EventAction): EventContext {
    const context = contextFor(eventId)
    assertRoleCan(action, context.role, { isPastEvent: context.isPast })
    return context
  }

  /**
   * What only the client side and personal events may read: phone numbers,
   * message history and unknown responses never reach the venue (D111).
   */
  function assertNotVenueSide(context: EventContext): void {
    if (isVenueSide(context.role)) {
      throw new DomainError('FORBIDDEN', { action: 'VIEW_GUEST_CONTACTS' })
    }
  }

  /**
   * What shows guests' personal details (unknown responses, who was sent
   * what, a guest's message): never the venue, nor a Super User on someone
   * else's event (D111, D128).
   */
  function assertSeesPersonalDetails(context: EventContext): void {
    if (!seesPersonalDetails(context.role)) {
      throw new DomainError('FORBIDDEN', { action: 'PERSONAL_DETAILS' })
    }
  }

  /** A guest as this viewer may see it: without the phone for the venue or a Super User. */
  function guestFor(context: EventContext, guest: Guest): Guest {
    return seesPersonalDetails(context.role)
      ? guest
      : { ...guest, phone: '', normalizedPhone: '' }
  }

  function eventGuests(eventId: Id): Guest[] {
    return state.guests.filter((guest) => guest.eventId === eventId)
  }

  function activeGuest(eventId: Id, guestId: Id): Guest {
    return (
      state.guests.find(
        (guest) =>
          guest.id === guestId && guest.eventId === eventId && !guest.deleted,
      ) ?? notFound('guest')
    )
  }

  /** The saved template filled in for a guest, and the link that sends it. */
  function prepareMessage(event: Event, guest: Guest): MessagePreview {
    const template = state.messageTemplates.find(
      (candidate) => candidate.eventId === event.id,
    )
    const message = renderMessage(
      template?.body ?? '',
      messageValuesFor(guest, event, baseUrl),
    )
    return {
      message,
      launchUrl: buildWhatsAppUrl(guest.normalizedPhone, message),
    }
  }

  function eventTables(eventId: Id): EventTable[] {
    return state.tables.filter((table) => table.eventId === eventId)
  }

  /** The stored plan, or an empty one; only tables that still exist. */
  function layoutOf(eventId: Id): EventLayout {
    const stored =
      state.layouts.find((layout) => layout.eventId === eventId) ??
      emptyLayout(eventId)
    const tables = new Set(eventTables(eventId).map((table) => table.id))
    return {
      ...stored,
      placements: stored.placements.filter((placement) =>
        tables.has(placement.tableId),
      ),
    }
  }

  function tableOf(eventId: Id, tableId: Id): EventTable {
    return (
      state.tables.find(
        (table) => table.id === tableId && table.eventId === eventId,
      ) ?? notFound('table')
    )
  }

  function unknownOf(eventId: Id, unknownId: Id): UnknownRsvp {
    return (
      state.unknownRsvps.find(
        (unknown) => unknown.id === unknownId && unknown.eventId === eventId,
      ) ?? notFound('unknownRsvp')
    )
  }

  /** A response still awaiting review; a rejected one must be restored first. */
  function pendingUnknown(eventId: Id, unknownId: Id): UnknownRsvp {
    const unknown = unknownOf(eventId, unknownId)
    return unknown.rejectedAt ? notFound('unknownRsvp') : unknown
  }

  function replaceUnknown(unknown: UnknownRsvp): DemoState {
    return {
      ...state,
      unknownRsvps: state.unknownRsvps.map((candidate) =>
        candidate.id === unknown.id ? unknown : candidate,
      ),
    }
  }

  function replaceGuest(guest: Guest): DemoState {
    const exists = state.guests.some((candidate) => candidate.id === guest.id)
    return {
      ...state,
      guests: exists
        ? state.guests.map((candidate) =>
            candidate.id === guest.id ? guest : candidate,
          )
        : [...state.guests, guest],
    }
  }

  function accessInfo(context: EventContext): EventAccessInfo {
    return {
      event: context.event,
      role: context.role,
      isPast: context.isPast,
      venue: venueInfo(context.event),
    }
  }

  function venueInfo(event: Event): EventVenueInfo | null {
    const venueEvent = state.venueEvents?.find(
      (candidate) => candidate.eventId === event.id,
    )
    const organization = state.organizations?.find(
      (candidate) => candidate.id === venueEvent?.organizationId,
    )
    const space = state.venueSpaces?.find(
      (candidate) => candidate.id === venueEvent?.spaceId,
    )
    if (!venueEvent || !organization || !space) {
      return null
    }
    const accepted = venueEvent.client?.acceptedAt ? venueEvent.client : null
    return {
      organizationId: organization.id,
      name: organization.name,
      contactEmail: organization.contactEmail,
      contactPhone: organization.contactPhone,
      space: { id: space.id, name: space.name },
      status: venueEventStatus(venueEvent, event, now()),
      clientName: accepted?.name ?? null,
    }
  }

  function memberOf(eventId: Id, userId: Id): Member {
    const membership = state.memberships.find(
      (candidate) =>
        candidate.eventId === eventId && candidate.userId === userId,
    )
    const user = state.users.find((candidate) => candidate.id === userId)
    if (!membership || !user) {
      return notFound('membership')
    }
    return {
      user,
      role: membership.role,
      isCurrentUser: user.id === currentUserId(),
    }
  }

  function invitationOf(eventId: Id, invitationId: Id): EventInvitation {
    return (
      state.invitations.find(
        (invitation) =>
          invitation.id === invitationId && invitation.eventId === eventId,
      ) ?? notFound('invitation')
    )
  }

  /** The parties seated at a table: active, Approved, at that table. */
  function seatedAt(tableId: Id, guests: readonly Guest[]): Guest[] {
    return guests.filter(
      (guest) =>
        guest.tableId === tableId &&
        !guest.deleted &&
        guest.rsvpStatus === 'APPROVED',
    )
  }

  /**
   * Records a venue change for the client (D122), once a client has joined:
   * before that, nobody is on the client side to tell.
   */
  function withNotice(
    next: DemoState,
    fields: Omit<
      VenueNotice,
      'id' | 'actorName' | 'createdAt' | 'readBy' | 'handledAt'
    >,
  ): DemoState {
    if (
      !(next.clientTeam ?? []).some(
        (member) => member.eventId === fields.eventId,
      )
    ) {
      return next
    }
    return {
      ...next,
      venueNotices: [
        ...(next.venueNotices ?? []),
        {
          ...fields,
          id: newId('notice'),
          actorName: currentUser().name,
          createdAt: now().toISOString(),
          readBy: [],
          handledAt: null,
        },
      ],
    }
  }

  function noticeView(notice: VenueNotice): VenueNoticeView {
    const event = state.events.find(
      (candidate) => candidate.id === notice.eventId,
    )
    const venueEvent = state.venueEvents?.find(
      (candidate) => candidate.eventId === notice.eventId,
    )
    const venue = state.organizations?.find(
      (organization) => organization.id === venueEvent?.organizationId,
    )
    const guests = eventGuests(notice.eventId)
    const tables = eventTables(notice.eventId)
    const table = tables.find((candidate) => candidate.id === notice.tableId)
    const me = currentUserId()
    return {
      id: notice.id,
      eventId: notice.eventId,
      eventName: event?.name ?? '',
      venueName: venue?.name ?? '',
      kind: notice.kind,
      severity: noticeSeverity(notice),
      open: isNoticeOpen(notice, tables, guests, me),
      read: notice.readBy.includes(me),
      tableId: notice.tableId,
      tableNumber: notice.tableNumber,
      parties: notice.parties,
      people: notice.people,
      overBy: table ? overCapacity(table, guests) : 0,
      changes: notice.changes,
      note: notice.note,
      actorName: notice.actorName,
      createdAt: notice.createdAt,
    }
  }

  /** The client side of a venue event only (D113); the venue has its own. */
  function clientContext(eventId: Id, action: EventAction): EventContext {
    const context = authorize(eventId, action)
    if (!isClientSide(context.role)) {
      throw new DomainError('FORBIDDEN', { action })
    }
    return context
  }

  function assertClientInviteRole(role: string): void {
    if (role !== 'CLIENT_EDITOR' && role !== 'CLIENT_VIEWER') {
      throw new DomainError('VALIDATION', { field: 'role' })
    }
  }

  /** The lead's team operations (#15), checked by the event role. */
  function clientTeamOperations() {
    return {
      listNotices: (eventId?: Id) =>
        run('venues.listNotices', () => {
          const all = state.venueNotices ?? []
          if (eventId !== undefined) {
            // Either side of the event may see its venue changes.
            authorize(eventId, 'VIEW')
            return all
              .filter((notice) => notice.eventId === eventId)
              .map(noticeView)
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          }
          const me = currentUserId()
          const mine = new Set(
            (state.clientTeam ?? [])
              .filter((member) => member.userId === me)
              .map((member) => member.eventId),
          )
          return all
            .filter((notice) => mine.has(notice.eventId))
            .map(noticeView)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        }),

      markNoticesRead: (ids: Id[]) =>
        run('venues.markNoticesRead', () => {
          const me = currentUserId()
          const mine = new Set(
            (state.clientTeam ?? [])
              .filter((member) => member.userId === me)
              .map((member) => member.eventId),
          )
          commit({
            ...state,
            venueNotices: (state.venueNotices ?? []).map((notice) =>
              ids.includes(notice.id) &&
              mine.has(notice.eventId) &&
              !notice.readBy.includes(me)
                ? { ...notice, readBy: [...notice.readBy, me] }
                : notice,
            ),
          })
        }),

      handleNotice: (eventId: Id, noticeId: Id) =>
        run('venues.handleNotice', () => {
          clientContext(eventId, 'ASSIGN_SEATING')
          const notice = (state.venueNotices ?? []).find(
            (candidate) =>
              candidate.id === noticeId && candidate.eventId === eventId,
          )
          if (!notice || notice.kind !== 'TABLE_REMOVED') {
            return notFound('notice')
          }
          const me = currentUserId()
          commit({
            ...state,
            venueNotices: (state.venueNotices ?? []).map((candidate) =>
              candidate === notice
                ? {
                    ...candidate,
                    handledAt: now().toISOString(),
                    readBy: candidate.readBy.includes(me)
                      ? candidate.readBy
                      : [...candidate.readBy, me],
                  }
                : candidate,
            ),
          })
        }),

      getClientTeam: (eventId: Id) =>
        run('venues.getClientTeam', () => {
          clientContext(eventId, 'VIEW_PERMISSIONS')
          const venueEvent = state.venueEvents?.find(
            (candidate) => candidate.eventId === eventId,
          )
          const me = currentUserId()
          const order = { CLIENT_LEAD: 0, CLIENT_EDITOR: 1, CLIENT_VIEWER: 2 }
          const members = [
            ...(state.clientTeam ?? [])
              .filter((member) => member.eventId === eventId)
              .flatMap((member) => {
                const user = state.users.find(
                  (candidate) => candidate.id === member.userId,
                )
                return user
                  ? [
                      {
                        name: user.name,
                        email: user.email,
                        role: member.role,
                        since: member.since,
                        pending: false,
                        isYou: user.id === me,
                      },
                    ]
                  : []
              }),
            ...(state.clientTeamInvitations ?? [])
              .filter((invitation) => invitation.eventId === eventId)
              .map((invitation) => ({
                name: null,
                email: invitation.email,
                role: invitation.role,
                since: invitation.sentAt,
                pending: true,
                isYou: false,
              })),
          ].sort(
            (a, b) =>
              Number(a.pending) - Number(b.pending) ||
              order[a.role] - order[b.role] ||
              a.since.localeCompare(b.since),
          )
          const venue = state.organizations?.find(
            (organization) => organization.id === venueEvent?.organizationId,
          )
          const venueTeam = (state.venueMembers ?? [])
            .filter(
              (member) => member.organizationId === venueEvent?.organizationId,
            )
            .flatMap((member) => {
              const user = state.users.find(
                (candidate) => candidate.id === member.userId,
              )
              return user
                ? [{ name: user.name, email: user.email, role: member.role }]
                : []
            })
            .sort((a, b) =>
              a.role === b.role
                ? a.name.localeCompare(b.name)
                : a.role === 'VENUE_OWNER'
                  ? -1
                  : 1,
            )
          return { members, venueName: venue?.name ?? '', venueTeam }
        }),

      inviteToClientTeam: (
        eventId: Id,
        email: string,
        role: ClientInviteRole,
      ) =>
        run('venues.inviteToClientTeam', () => {
          clientContext(eventId, 'MANAGE_PERMISSIONS')
          assertClientInviteRole(role)
          const address = assertEmail(email)
          const user = state.users.find(
            (candidate) => normalizeEmail(candidate.email) === address,
          )
          if (
            user &&
            state.clientTeam?.some(
              (member) =>
                member.eventId === eventId && member.userId === user.id,
            )
          ) {
            throw new DomainError('ALREADY_MEMBER')
          }
          if (
            state.clientTeamInvitations?.some(
              (invitation) =>
                invitation.eventId === eventId && invitation.email === address,
            )
          ) {
            throw new DomainError('ALREADY_INVITED')
          }
          // The two sides stay apart (D113).
          const venueEvent = state.venueEvents?.find(
            (candidate) => candidate.eventId === eventId,
          )
          if (
            user &&
            state.venueMembers?.some(
              (member) =>
                member.organizationId === venueEvent?.organizationId &&
                member.userId === user.id,
            )
          ) {
            throw new DomainError('FORBIDDEN', { reason: 'venueMember' })
          }
          const at = now().toISOString()
          commit(
            user
              ? {
                  ...state,
                  clientTeam: [
                    ...(state.clientTeam ?? []),
                    { eventId, userId: user.id, role, since: at },
                  ],
                }
              : {
                  ...state,
                  clientTeamInvitations: [
                    ...(state.clientTeamInvitations ?? []),
                    { eventId, email: address, role, sentAt: at },
                  ],
                },
          )
        }),

      changeClientTeamRole: (
        eventId: Id,
        email: string,
        role: ClientInviteRole,
      ) =>
        run('venues.changeClientTeamRole', () => {
          clientContext(eventId, 'MANAGE_PERMISSIONS')
          assertClientInviteRole(role)
          const address = normalizeEmail(email)
          const user = state.users.find(
            (candidate) => normalizeEmail(candidate.email) === address,
          )
          const member = state.clientTeam?.find(
            (candidate) =>
              candidate.eventId === eventId && candidate.userId === user?.id,
          )
          const invitation = state.clientTeamInvitations?.find(
            (candidate) =>
              candidate.eventId === eventId && candidate.email === address,
          )
          if (member?.role === 'CLIENT_LEAD') {
            throw new DomainError('SELF_PERMISSION')
          }
          if (!member && !invitation) {
            return notFound('membership')
          }
          commit({
            ...state,
            clientTeam: (state.clientTeam ?? []).map((candidate) =>
              candidate === member ? { ...candidate, role } : candidate,
            ),
            clientTeamInvitations: (state.clientTeamInvitations ?? []).map(
              (candidate) =>
                candidate === invitation ? { ...candidate, role } : candidate,
            ),
          })
        }),

      removeFromClientTeam: (eventId: Id, email: string) =>
        run('venues.removeFromClientTeam', () => {
          clientContext(eventId, 'MANAGE_PERMISSIONS')
          const address = normalizeEmail(email)
          const user = state.users.find(
            (candidate) => normalizeEmail(candidate.email) === address,
          )
          const member = state.clientTeam?.find(
            (candidate) =>
              candidate.eventId === eventId && candidate.userId === user?.id,
          )
          const invitation = state.clientTeamInvitations?.find(
            (candidate) =>
              candidate.eventId === eventId && candidate.email === address,
          )
          if (member?.role === 'CLIENT_LEAD') {
            throw new DomainError('SELF_PERMISSION')
          }
          if (!member && !invitation) {
            return notFound('membership')
          }
          commit({
            ...state,
            clientTeam: (state.clientTeam ?? []).filter(
              (candidate) => candidate !== member,
            ),
            clientTeamInvitations: (state.clientTeamInvitations ?? []).filter(
              (candidate) => candidate !== invitation,
            ),
          })
        }),
    }
  }

  /** Roles arrive from outside the type system, so they are checked. */
  function assertRole(role: EventRole): void {
    if (!EVENT_ROLES.includes(role)) {
      throw new DomainError('VALIDATION', { field: 'role' })
    }
  }

  return {
    // The demo sends no email (D88): its user counts as verified, and the
    // email actions do not exist here.
    session: {
      getCurrentUser: () => run('session.getCurrentUser', currentUser),
      getEmailVerified: () => run('session.getEmailVerified', () => true),
      resendVerification: () =>
        run('session.resendVerification', () => notFound('email')),
    },

    events: {
      list: () =>
        run('events.list', () =>
          state.events
            // A venue's events are in its own workspace (V2.2); among My
            // Events only for their client side (#13).
            .filter((event) =>
              isVenueManaged(event.id)
                ? isClientSide(venueRoleFor(event.id) ?? null)
                : effectiveRole(actorFor(event.id)) !== null,
            )
            .map((event) => ({
              ...accessInfo(contextFor(event.id)),
              confirmedAttendees: computeDashboardMetrics(
                eventGuests(event.id),
                [],
              ).confirmedAttendees,
            }))
            .sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt)),
        ),

      get: (eventId) =>
        run('events.get', () => accessInfo(authorize(eventId, 'VIEW'))),

      create: (input) =>
        run('events.create', () => {
          const fields = validateEventInput(input)
          const coverImage = validateCoverImage(input.coverImage ?? null)
          assertStartsInFuture(fields.startsAt, now())
          const id = newId('evt')
          const event: Event = {
            ...fields,
            id,
            coverImage,
            rsvpSlug: `${id}-${state.nextId.toString(36)}`,
          }
          commit({
            ...state,
            events: [...state.events, event],
            memberships: [
              ...state.memberships,
              { eventId: id, userId: currentUserId(), role: 'OWNER' },
            ],
            rsvpSettings: [...state.rsvpSettings, defaultRsvpSettings(event)],
            messageTemplates: [
              ...state.messageTemplates,
              defaultMessageTemplate(event),
            ],
          })
          return event
        }),

      duplicate: (eventId, input) =>
        run('events.duplicate', () => {
          const { event: source } = authorize(eventId, 'DUPLICATE_EVENT')
          const fields = validateEventInput({
            ...source,
            name: input.name,
            startsAt: input.startsAt,
          })
          assertStartsInFuture(fields.startsAt, now())
          const id = newId('evt')
          const event: Event = {
            ...fields,
            id,
            coverImage: source.coverImage,
            rsvpSlug: `${id}-${state.nextId.toString(36)}`,
          }
          const settings =
            state.rsvpSettings.find(
              (candidate) => candidate.eventId === eventId,
            ) ?? defaultRsvpSettings(event)
          const template =
            state.messageTemplates.find(
              (candidate) => candidate.eventId === eventId,
            ) ?? defaultMessageTemplate(event)
          const tables = eventTables(eventId).map((table) => ({
            ...table,
            id: newId('tbl'),
            eventId: id,
          }))
          const sourceLayout = layoutOf(eventId)
          const copiedId = new Map(
            eventTables(eventId).map((table, index) => [
              table.id,
              tables[index]!.id,
            ]),
          )
          const layout: EventLayout = {
            ...sourceLayout,
            eventId: id,
            placements: sourceLayout.placements.map((placement) => ({
              ...placement,
              tableId: copiedId.get(placement.tableId)!,
            })),
            objects: sourceLayout.objects.map((object) => ({ ...object })),
            version: 0,
          }
          commit({
            ...state,
            events: [...state.events, event],
            memberships: [
              ...state.memberships,
              { eventId: id, userId: currentUserId(), role: 'OWNER' },
            ],
            rsvpSettings: [
              ...state.rsvpSettings,
              {
                ...settings,
                eventId: id,
                // The copy is a new occasion, so its calendar entry follows it.
                calendar: { ...settings.calendar, ...calendarStartOf(event) },
                youtube: { ...settings.youtube },
              },
            ],
            messageTemplates: [
              ...state.messageTemplates,
              { ...template, eventId: id },
            ],
            tables: [...state.tables, ...tables],
            layouts: [...state.layouts, layout],
          })
          return event
        }),

      remove: (eventId) =>
        run('events.remove', () => {
          authorize(eventId, 'DELETE_EVENT')
          const kept = <Item extends { eventId: Id }>(items: Item[]): Item[] =>
            items.filter((item) => item.eventId !== eventId)
          commit({
            ...state,
            events: state.events.filter((event) => event.id !== eventId),
            memberships: kept(state.memberships),
            invitations: kept(state.invitations),
            guests: kept(state.guests),
            unknownRsvps: kept(state.unknownRsvps),
            rsvpSettings: kept(state.rsvpSettings),
            messageTemplates: kept(state.messageTemplates),
            messageSends: kept(state.messageSends),
            tables: kept(state.tables),
            layouts: kept(state.layouts),
          })
        }),

      update: (eventId, input) =>
        run('events.update', () => {
          const context = contextFor(eventId)
          const { event } = context
          // The schedule and the settings can belong to different sides of a
          // venue-managed event (D113); each part changed needs its own right.
          for (const action of eventUpdateActions(event, input)) {
            assertRoleCan(action, context.role, {
              isPastEvent: context.isPast,
            })
          }
          const fields = validateEventInput(input)
          const coverImage =
            input.coverImage === undefined
              ? event.coverImage
              : validateCoverImage(input.coverImage)
          // A date in the past would lock the event the moment it is saved.
          assertStartsInFuture(fields.startsAt, now())
          assertMaxAttendeesCoversConfirmed(
            fields.maxAttendees,
            event.maxAttendees,
            computeDashboardMetrics(eventGuests(eventId), [])
              .confirmedAttendees,
          )
          const updated: Event = { ...event, ...fields, coverImage }
          const next: DemoState = {
            ...state,
            events: state.events.map((candidate) =>
              candidate.id === eventId ? updated : candidate,
            ),
          }
          // The venue moving the date, the place or the maximum is news for
          // the client (D114).
          const changes: VenueDetailChange[] = isVenueSide(context.role)
            ? [
                ...(updated.startsAt !== event.startsAt ||
                updated.timeZone !== event.timeZone
                  ? (['date'] as const)
                  : []),
                ...((updated.location ?? '') !== (event.location ?? '')
                  ? (['address'] as const)
                  : []),
                ...(updated.maxAttendees !== event.maxAttendees
                  ? (['maxAttendees'] as const)
                  : []),
              ]
            : []
          commit(
            changes.length === 0
              ? next
              : withNotice(next, {
                  eventId,
                  kind: 'DETAILS_CHANGED',
                  tableId: null,
                  tableNumber: null,
                  parties: 0,
                  people: 0,
                  guestIds: [],
                  changes,
                  note: null,
                }),
          )
          return updated
        }),
    },

    guests: {
      list: (eventId) =>
        run('guests.list', () => {
          const context = authorize(eventId, 'VIEW')
          return eventGuests(eventId)
            .filter((guest) => !guest.deleted)
            .map((guest) => guestFor(context, guest))
        }),

      create: (eventId, input) =>
        run('guests.create', () => {
          const { event } = authorize(eventId, 'EDIT_GUESTS')
          const { guest } = addGuest(state.guests, event, input, newId('gst'))
          commit(replaceGuest(guest))
          return guest
        }),

      update: (eventId, guestId, input) =>
        run('guests.update', () => {
          const { event } = authorize(eventId, 'EDIT_GUESTS')
          const guest = editGuest(
            state.guests,
            activeGuest(eventId, guestId),
            input,
            event.country,
          )
          commit(replaceGuest(guest))
          return guest
        }),

      remove: (eventId, guestId) =>
        run('guests.remove', () => {
          authorize(eventId, 'EDIT_GUESTS')
          commit(replaceGuest(softDeleteGuest(activeGuest(eventId, guestId))))
        }),

      setRsvp: (eventId, guestId, input) =>
        run('guests.setRsvp', () => {
          const { event } = authorize(eventId, 'EDIT_GUESTS')
          const guest = activeGuest(eventId, guestId)
          const updated = applyRsvp(
            guest,
            resolveRsvp(
              input.status,
              input.attendees,
              event.defaultAllowedAttendees,
            ),
            now().toISOString(),
          )
          commit(replaceGuest(updated))
          return updated
        }),

      assignTable: (eventId, guestId, tableId) =>
        run('guests.assignTable', () => {
          authorize(eventId, 'ASSIGN_SEATING')
          const guest = activeGuest(eventId, guestId)
          const table = tableId === null ? null : tableOf(eventId, tableId)
          assertCanAssign(guest, table, state.guests)
          const updated: Guest = { ...guest, tableId }
          commit(replaceGuest(updated))
          return updated
        }),

      removeMany: (eventId, guestIds) =>
        run('guests.removeMany', () => {
          authorize(eventId, 'EDIT_GUESTS')
          const removed = new Map(
            [...new Set(guestIds)].map((guestId) => [
              guestId,
              softDeleteGuest(activeGuest(eventId, guestId)),
            ]),
          )
          commit({
            ...state,
            guests: state.guests.map((guest) => removed.get(guest.id) ?? guest),
          })
        }),

      setGroup: (eventId, guestIds, group) =>
        run('guests.setGroup', () => {
          authorize(eventId, 'EDIT_GUESTS')
          const ids = new Set(guestIds)
          ids.forEach((guestId) => activeGuest(eventId, guestId))
          const resolved = resolveGroup(state.guests, eventId, group)
          commit({
            ...state,
            guests: state.guests.map((guest) =>
              ids.has(guest.id) ? { ...guest, group: resolved } : guest,
            ),
          })
        }),

      importMany: (eventId, inputs) =>
        run('guests.importMany', () => {
          const { event } = authorize(eventId, 'EDIT_GUESTS')
          let guests = state.guests
          let created = 0
          let restored = 0
          for (const input of inputs) {
            const result = addGuest(guests, event, input, newId('gst'))
            if (result.restored) {
              restored += 1
              guests = guests.map((guest) =>
                guest.id === result.guest.id ? result.guest : guest,
              )
            } else {
              created += 1
              guests = [...guests, result.guest]
            }
          }
          commit({ ...state, guests })
          return { created, restored }
        }),
    },

    unknownGuests: {
      list: (eventId) =>
        run('unknownGuests.list', () => {
          assertSeesPersonalDetails(authorize(eventId, 'VIEW'))
          return state.unknownRsvps
            .filter(
              (unknown) => unknown.eventId === eventId && !unknown.rejectedAt,
            )
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
        }),

      listRejected: (eventId) =>
        run('unknownGuests.listRejected', () => {
          assertSeesPersonalDetails(authorize(eventId, 'VIEW'))
          return state.unknownRsvps
            .filter(
              (unknown) => unknown.eventId === eventId && unknown.rejectedAt,
            )
            .sort((a, b) =>
              (b.rejectedAt ?? '').localeCompare(a.rejectedAt ?? ''),
            )
        }),

      convertToGuest: (eventId, unknownId, input) =>
        run('unknownGuests.convertToGuest', () => {
          const { event } = authorize(eventId, 'EDIT_GUESTS')
          const unknown = pendingUnknown(eventId, unknownId)
          // The international form reads the same whatever the event's country.
          const { guest } = addGuest(
            state.guests,
            event,
            { ...input, phone: unknown.normalizedPhone },
            newId('gst'),
          )
          const updated: Guest = {
            ...applyRsvp(
              guest,
              resolveRsvp(
                unknown.rsvpStatus,
                unknown.confirmedAttendees,
                answeredLimit(event, unknown.confirmedAttendees),
              ),
              unknown.submittedAt,
            ),
            invitationName: unknown.name,
          }
          commit({
            ...replaceGuest(updated),
            unknownRsvps: state.unknownRsvps.filter(
              (candidate) => candidate.id !== unknownId,
            ),
          })
          return updated
        }),

      mergeIntoGuest: (eventId, unknownId, guestId) =>
        run('unknownGuests.mergeIntoGuest', () => {
          const { event } = authorize(eventId, 'EDIT_GUESTS')
          const unknown = pendingUnknown(eventId, unknownId)
          const guest = activeGuest(eventId, guestId)
          const updated: Guest = {
            ...applyRsvp(
              guest,
              resolveRsvp(
                unknown.rsvpStatus,
                unknown.confirmedAttendees,
                answeredLimit(event, unknown.confirmedAttendees),
              ),
              unknown.submittedAt,
            ),
            invitationName: unknown.name,
          }
          commit({
            ...replaceGuest(updated),
            unknownRsvps: state.unknownRsvps.filter(
              (candidate) => candidate.id !== unknownId,
            ),
          })
          return updated
        }),

      reject: (eventId, unknownId) =>
        run('unknownGuests.reject', () => {
          authorize(eventId, 'EDIT_GUESTS')
          const unknown = pendingUnknown(eventId, unknownId)
          commit(
            replaceUnknown({ ...unknown, rejectedAt: now().toISOString() }),
          )
        }),

      restore: (eventId, unknownId) =>
        run('unknownGuests.restore', () => {
          authorize(eventId, 'EDIT_GUESTS')
          const unknown = unknownOf(eventId, unknownId)
          if (!unknown.rejectedAt) {
            return notFound('unknownRsvp')
          }
          const restored: UnknownRsvp = { ...unknown, rejectedAt: null }
          commit(replaceUnknown(restored))
          return restored
        }),
    },

    rsvp: {
      getSettings: (eventId) =>
        run('rsvp.getSettings', () => {
          assertNotVenueSide(authorize(eventId, 'VIEW'))
          return (
            state.rsvpSettings.find(
              (settings) => settings.eventId === eventId,
            ) ?? notFound('rsvpSettings')
          )
        }),

      updateSettings: (eventId, input) =>
        run('rsvp.updateSettings', () => {
          authorize(eventId, 'EDIT_RSVP_SETTINGS')
          const updated: RsvpSettings = {
            eventId,
            ...validateRsvpSettings(input),
          }
          commit({
            ...state,
            rsvpSettings: state.rsvpSettings.map((settings) =>
              settings.eventId === eventId ? updated : settings,
            ),
          })
          return updated
        }),

      // The public page has no signed-in user, so no role check applies.
      getPublicEvent: (rsvpSlug) =>
        run('rsvp.getPublicEvent', () => {
          const event =
            state.events.find((candidate) => candidate.rsvpSlug === rsvpSlug) ??
            notFound('event')
          const { eventId: _eventId, ...settings } =
            state.rsvpSettings.find(
              (candidate) => candidate.eventId === event.id,
            ) ?? defaultRsvpSettings(event)
          return {
            title: event.rsvpTitle ?? event.name,
            startsAt: event.startsAt,
            timeZone: event.timeZone,
            location: event.location,
            language: event.rsvpLanguage,
            country: event.country,
            isClosed: isEventPast(event, now()),
            maxSelectableAttendees: event.defaultAllowedAttendees,
            settings,
          }
        }),

      submit: (rsvpSlug, input) =>
        run('rsvp.submit', () => {
          const event =
            state.events.find((candidate) => candidate.rsvpSlug === rsvpSlug) ??
            notFound('event')
          if (isEventPast(event, now())) {
            throw new DomainError('RSVP_CLOSED')
          }
          const { name } = validatePublicRsvpInput(input)
          const normalizedPhone = normalizePhone(input.phone, event.country)
          const respondedAt = now().toISOString()
          const guest = state.guests.find(
            (candidate) =>
              candidate.eventId === event.id &&
              candidate.normalizedPhone === normalizedPhone &&
              !candidate.deleted,
          )

          if (guest) {
            const outcome = resolveRsvp(
              input.status,
              input.attendees,
              event.defaultAllowedAttendees,
            )
            commit(
              replaceGuest({
                ...applyRsvp(guest, outcome, respondedAt),
                invitationName: name,
              }),
            )
            return {
              status: input.status,
              confirmedAttendees: outcome.confirmedAttendees,
            }
          }

          const outcome = resolveRsvp(
            input.status,
            input.attendees,
            event.defaultAllowedAttendees,
          )
          const existing = state.unknownRsvps.find(
            (candidate) =>
              candidate.eventId === event.id &&
              candidate.normalizedPhone === normalizedPhone,
          )
          const unknown: UnknownRsvp = {
            id: existing?.id ?? newId('unk'),
            eventId: event.id,
            name,
            phone: formatPhone(normalizedPhone),
            normalizedPhone,
            rsvpStatus: input.status,
            confirmedAttendees: outcome.confirmedAttendees,
            submittedAt: respondedAt,
            // A new answer from a rejected phone is new information to review.
            rejectedAt: null,
          }
          commit({
            ...state,
            unknownRsvps: existing
              ? state.unknownRsvps.map((candidate) =>
                  candidate.id === existing.id ? unknown : candidate,
                )
              : [...state.unknownRsvps, unknown],
          })
          return {
            status: input.status,
            confirmedAttendees: outcome.confirmedAttendees,
          }
        }),
    },

    messages: {
      getTemplate: (eventId) =>
        run('messages.getTemplate', () => {
          assertNotVenueSide(authorize(eventId, 'VIEW'))
          return (
            state.messageTemplates.find(
              (template) => template.eventId === eventId,
            ) ?? notFound('messageTemplate')
          )
        }),

      updateTemplate: (eventId, body) =>
        run('messages.updateTemplate', () => {
          authorize(eventId, 'EDIT_MESSAGE')
          const updated = { eventId, body: validateTemplate(body) }
          commit({
            ...state,
            messageTemplates: state.messageTemplates.map((template) =>
              template.eventId === eventId ? updated : template,
            ),
          })
          return updated
        }),

      getDefaultTemplate: (eventId) =>
        run('messages.getDefaultTemplate', () => {
          const context = authorize(eventId, 'VIEW')
          assertNotVenueSide(context)
          const { event } = context
          return defaultMessageTemplate(event).body
        }),

      getValues: (eventId, guestId) =>
        run('messages.getValues', () => {
          const context = authorize(eventId, 'VIEW')
          assertSeesPersonalDetails(context)
          const { event } = context
          return messageValuesFor(
            guestId === null
              ? SAMPLE_GUEST[event.rsvpLanguage]
              : activeGuest(eventId, guestId),
            event,
            baseUrl,
          )
        }),

      preview: (eventId, guestId) =>
        run('messages.preview', () => {
          const context = authorize(eventId, 'VIEW')
          assertSeesPersonalDetails(context)
          const { event } = context
          return prepareMessage(event, activeGuest(eventId, guestId))
        }),

      send: (eventId, guestId) =>
        run('messages.send', () => {
          const { event } = authorize(eventId, 'SEND_MESSAGE')
          const guest = activeGuest(eventId, guestId)
          const { message, launchUrl } = prepareMessage(event, guest)
          if (message.trim() === '') {
            throw new DomainError('VALIDATION', { field: 'template' })
          }
          const sentAt = now().toISOString()
          const updated = recordInvitationSent(guest, sentAt)
          const send = { id: newId('snd'), eventId, guestId, sentAt, message }
          commit({
            ...replaceGuest(updated),
            messageSends: [...state.messageSends, send],
          })
          // Counted when the link is handed over: whether WhatsApp's own
          // Send was then pressed cannot be known.
          return { guest: updated, send, launchUrl }
        }),

      listSends: (eventId) =>
        run('messages.listSends', () => {
          assertSeesPersonalDetails(authorize(eventId, 'VIEW'))
          const guestsById = new Map(
            eventGuests(eventId).map((guest) => [guest.id, guest]),
          )
          return state.messageSends
            .filter((send) => send.eventId === eventId)
            .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
            .map((send) => {
              const guest = guestsById.get(send.guestId)
              return {
                ...send,
                guestName: guest ? guestFullName(guest) : '',
                phone: guest?.phone ?? '',
                guestActive: guest !== undefined && !guest.deleted,
              }
            })
        }),
    },

    tables: {
      list: (eventId) =>
        run('tables.list', () => {
          authorize(eventId, 'VIEW')
          return eventTables(eventId)
            .sort((a, b) => a.number - b.number)
            .map((table) => {
              const assigned = tableOccupancy(table.id, state.guests)
              return { table, assigned, available: table.capacity - assigned }
            })
        }),

      create: (eventId, input) =>
        run('tables.create', () => {
          authorize(eventId, 'EDIT_TABLES')
          const table: EventTable = {
            id: newId('tbl'),
            eventId,
            ...validateTableInput(input, eventTables(eventId), null),
          }
          commit({ ...state, tables: [...state.tables, table] })
          return table
        }),

      update: (eventId, tableId, input, options) =>
        run('tables.update', () => {
          const context = authorize(eventId, 'EDIT_TABLES')
          const before = tableOf(eventId, tableId)
          const updated: EventTable = {
            ...before,
            ...validateTableInput(input, eventTables(eventId), tableId),
          }
          const guests = eventGuests(eventId)
          const overBefore = overCapacity(before, guests)
          const overAfter = overCapacity(updated, guests)
          let next: DemoState = {
            ...state,
            tables: state.tables.map((table) =>
              table.id === tableId ? updated : table,
            ),
          }
          // Fewer chairs than the client's seated guests (D122): they stay,
          // the table goes over capacity, and the client is told to act.
          if (isVenueSide(context.role) && overAfter > overBefore) {
            const note = validateVenueNote(options?.note)
            if (!options?.acknowledgeSeated) {
              throw new DomainError('VALIDATION', {
                reason: 'seated',
                over: overAfter,
              })
            }
            const seated = seatedAt(tableId, guests)
            next = withNotice(next, {
              eventId,
              kind: 'TABLE_OVER_CAPACITY',
              tableId,
              tableNumber: updated.number,
              parties: seated.length,
              people: seated.reduce(
                (sum, guest) => sum + (guest.confirmedAttendees ?? 0),
                0,
              ),
              guestIds: [],
              changes: [],
              note,
            })
          }
          commit(next)
          return updated
        }),

      remove: (eventId, tableId, options) =>
        run('tables.remove', () => {
          const context = authorize(eventId, 'EDIT_TABLES')
          const removed = tableOf(eventId, tableId)
          const seated = seatedAt(tableId, eventGuests(eventId))
          let notice: DemoState = state
          // A table with the client's guests (D114): they lose their seats,
          // and the client is told to seat them again.
          if (isVenueSide(context.role) && seated.length > 0) {
            const note = validateVenueNote(options?.note)
            if (!options?.acknowledgeSeated) {
              throw new DomainError('VALIDATION', {
                reason: 'seated',
                parties: seated.length,
              })
            }
            notice = withNotice(state, {
              eventId,
              kind: 'TABLE_REMOVED',
              tableId,
              tableNumber: removed.number,
              parties: seated.length,
              people: seated.reduce(
                (sum, guest) => sum + (guest.confirmedAttendees ?? 0),
                0,
              ),
              guestIds: seated.map((guest) => guest.id),
              changes: [],
              note,
            })
          }
          commit({
            ...notice,
            tables: state.tables.filter((table) => table.id !== tableId),
            guests: state.guests.map((guest) =>
              guest.tableId === tableId ? { ...guest, tableId: null } : guest,
            ),
            layouts: state.layouts.map((layout) => ({
              ...layout,
              placements: layout.placements.filter(
                (placement) => placement.tableId !== tableId,
              ),
            })),
          })
        }),
    },

    layout: {
      get: (eventId) =>
        run('layout.get', () => {
          authorize(eventId, 'VIEW')
          return layoutOf(eventId)
        }),

      save: (eventId, input) =>
        run('layout.save', () => {
          authorize(eventId, 'EDIT_LAYOUT')
          const current = layoutOf(eventId)
          assertLayoutVersion(input.version, current.version)
          // The demo keeps the picture itself, so its address is the picture.
          const saved: EventLayout = {
            eventId,
            ...validateLayoutInput(input, eventTables(eventId)),
            version: current.version + 1,
          }
          commit({
            ...state,
            layouts: [
              ...state.layouts.filter((layout) => layout.eventId !== eventId),
              saved,
            ],
          })
          return saved
        }),
    },

    permissions: {
      list: (eventId) =>
        run('permissions.list', () => {
          authorize(eventId, 'VIEW_PERMISSIONS')
          const order: Record<EventRole, number> = {
            OWNER: 0,
            ADMIN: 1,
            VIEWER: 2,
          }
          return {
            members: state.memberships
              .filter((membership) => membership.eventId === eventId)
              .map((membership) => memberOf(eventId, membership.userId))
              .sort(
                (a, b) =>
                  order[a.role] - order[b.role] ||
                  a.user.name.localeCompare(b.user.name),
              ),
            invitations: state.invitations
              .filter((invitation) => invitation.eventId === eventId)
              .sort((a, b) => a.email.localeCompare(b.email)),
          }
        }),

      invite: (eventId, emailInput, role) =>
        run('permissions.invite', () => {
          const { actor } = authorize(eventId, 'MANAGE_PERMISSIONS')
          const email = assertEmail(emailInput)
          assertRole(role)
          const user = findAccountByEmail(state.users, email)
          if (user) {
            if (
              state.memberships.some(
                (membership) =>
                  membership.eventId === eventId &&
                  membership.userId === user.id,
              )
            ) {
              throw new DomainError('ALREADY_MEMBER')
            }
            assertCanChangeMembership(actor, state.memberships, {
              eventId,
              userId: user.id,
              newRole: role,
            })
            commit({
              ...state,
              memberships: [
                ...state.memberships,
                { eventId, userId: user.id, role },
              ],
            })
            return { kind: 'member', member: memberOf(eventId, user.id) }
          }
          if (
            state.invitations.some(
              (invitation) =>
                invitation.eventId === eventId && invitation.email === email,
            )
          ) {
            throw new DomainError('ALREADY_INVITED')
          }
          assertCanChangeInvitation(actor, { currentRole: null, newRole: role })
          const invitation: EventInvitation = {
            id: newId('inv'),
            eventId,
            email,
            role,
          }
          commit({
            ...state,
            invitations: [...state.invitations, invitation],
          })
          return { kind: 'invitation', invitation }
        }),

      changeRole: (eventId, userId, role) =>
        run('permissions.changeRole', () => {
          const { actor } = authorize(eventId, 'MANAGE_PERMISSIONS')
          assertRole(role)
          memberOf(eventId, userId)
          assertCanChangeMembership(actor, state.memberships, {
            eventId,
            userId,
            newRole: role,
          })
          commit({
            ...state,
            memberships: state.memberships.map((membership) =>
              membership.eventId === eventId && membership.userId === userId
                ? { ...membership, role }
                : membership,
            ),
          })
          return memberOf(eventId, userId)
        }),

      revoke: (eventId, userId) =>
        run('permissions.revoke', () => {
          const { actor } = authorize(eventId, 'MANAGE_PERMISSIONS')
          assertCanChangeMembership(actor, state.memberships, {
            eventId,
            userId,
            newRole: null,
          })
          commit({
            ...state,
            memberships: state.memberships.filter(
              (membership) =>
                !(
                  membership.eventId === eventId && membership.userId === userId
                ),
            ),
          })
        }),

      changeInvitationRole: (eventId, invitationId, role) =>
        run('permissions.changeInvitationRole', () => {
          const { actor } = authorize(eventId, 'MANAGE_PERMISSIONS')
          assertRole(role)
          const current = invitationOf(eventId, invitationId)
          assertCanChangeInvitation(actor, {
            currentRole: current.role,
            newRole: role,
          })
          const changed = { ...current, role }
          commit({
            ...state,
            invitations: state.invitations.map((invitation) =>
              invitation.id === invitationId ? changed : invitation,
            ),
          })
          return changed
        }),

      cancelInvitation: (eventId, invitationId) =>
        run('permissions.cancelInvitation', () => {
          const { actor } = authorize(eventId, 'MANAGE_PERMISSIONS')
          const current = invitationOf(eventId, invitationId)
          assertCanChangeInvitation(actor, {
            currentRole: current.role,
            newRole: null,
          })
          commit({
            ...state,
            invitations: state.invitations.filter(
              (invitation) => invitation.id !== invitationId,
            ),
          })
        }),

      resendInvitation: () =>
        run('permissions.resendInvitation', () => notFound('email')),
    },

    dashboard: {
      get: (eventId) =>
        run('dashboard.get', () => {
          const context = authorize(eventId, 'VIEW')
          const { event } = context
          const guests = eventGuests(eventId)
          const tables = eventTables(eventId)
          const metrics = computeDashboardMetrics(guests, tables)
          const names = new Map(
            guests.map((guest) => [
              guest.id,
              `${guest.firstName} ${guest.lastName}`.trim(),
            ]),
          )
          return {
            metrics,
            warnings: computeDashboardWarnings(event, metrics, guests, tables),
            recentActivity: deriveRecentActivity(
              guests,
              // Who was sent what is personal (D111, D128).
              seesPersonalDetails(context.role)
                ? state.messageSends.filter((send) => send.eventId === eventId)
                : [],
              RECENT_ACTIVITY_LIMIT,
            ).map((entry) => ({
              ...entry,
              guestName: names.get(entry.guestId) ?? '',
            })),
          }
        }),
    },

    files: {
      readGuestFile: (eventId, file) =>
        run('files.readGuestFile', async () => {
          authorize(eventId, 'EDIT_GUESTS')
          return readSpreadsheet(file)
        }),

      exportGuests: (eventId, request) =>
        run('files.exportGuests', () => {
          authorize(eventId, 'EXPORT_GUESTS')
          const ids = new Set(request.guestIds)
          return spreadsheetBlob(
            buildGuestExportTable(
              buildGuestExportRows(
                eventGuests(eventId).filter((guest) => ids.has(guest.id)),
                eventTables(eventId),
              ),
              request.labels,
            ),
            request,
          )
        }),

      exportSeating: (eventId, request) =>
        run('files.exportSeating', () => {
          const context = authorize(eventId, 'EXPORT')
          return spreadsheetBlob(
            buildSeatingExportTable(
              buildSeatingDetailRows(
                eventGuests(eventId),
                eventTables(eventId).filter(
                  (table) =>
                    request.tableIds === undefined ||
                    request.tableIds.includes(table.id),
                ),
              ),
              request.headings,
              // No phones for the venue (D118) or a Super User (D128).
              seesPersonalDetails(context.role)
                ? undefined
                : SEATING_EXPORT_COLUMNS_WITHOUT_PHONE,
            ),
            request,
          )
        }),
    },

    system: {
      getVersion: () => run('system.getVersion', () => notFound('system')),
      getEmailStatus: () =>
        run('system.getEmailStatus', () => notFound('system')),
      sendTestEmail: () =>
        run('system.sendTestEmail', () => notFound('system')),
    },

    notifications: {
      list: () =>
        run('notifications.list', () => {
          const items = demoNotifications()
          return {
            items,
            unread: items.filter((item) => !item.read).length,
          }
        }),

      markRead: (id) =>
        run('notifications.markRead', () => {
          const items = demoNotifications()
          if (id !== undefined && !items.some((item) => item.id === id)) {
            notFound('notification')
          }
          const marked = id === undefined ? items.map((item) => item.id) : [id]
          commit({
            ...state,
            readNotifications: [
              ...new Set([...(state.readNotifications ?? []), ...marked]),
            ],
          })
        }),
    },

    preferences: createPreferencesService(preferencesPersistence),

    demo: !demoControls
      ? null
      : {
          getRole: () => run('demo.getRole', () => state.demoRole),

          setRole: (role) =>
            run('demo.setRole', () => {
              if (role !== null) {
                assertRole(role)
              }
              commit({ ...state, demoRole: role })
            }),

          getViewAs: () =>
            run('demo.getViewAs', () => {
              const client = demoClient()
              const self = state.users.find(
                (user) => user.id === state.currentUserId,
              )
              const venue = state.organizations?.find((organization) =>
                state.venueMembers?.some(
                  (member) =>
                    member.organizationId === organization.id &&
                    member.userId === state.currentUserId,
                ),
              )
              if (!venues || !client || !self || !venue) {
                return null
              }
              return {
                view: state.viewAsClient ? 'CLIENT' : 'SELF',
                self: { name: self.name, venueName: venue.name },
                client: {
                  name: client.name,
                  eventId: client.eventId,
                  eventName: client.eventName,
                },
              }
            }),

          setViewAs: (view) =>
            run('demo.setViewAs', () => {
              if (view === 'CLIENT' && (!venues || !demoClient())) {
                throw new DomainError('NOT_FOUND', { entity: 'client' })
              }
              // The client has no personal role to simulate.
              commit({
                ...state,
                viewAsClient: view === 'CLIENT',
                demoRole: view === 'CLIENT' ? null : state.demoRole,
              })
            }),

          reset: () =>
            run('demo.reset', () => {
              persistence.clear()
              commit(seed(now()))
            }),

          // The demo's clock belongs to its backend, which tells this.
          getEndsAt: () => run('demo.getEndsAt', () => null),

          consumeRegeneratedNotice: () => {
            const result = regenerated
            regenerated = false
            return result
          },
        },

    venues: venues
      ? {
          ...createMockVenues({
            state: () => state,
            commit,
            newId,
            run: (operation, action) => run(operation, action),
            currentUserId,
            now,
          }),
          ...clientTeamOperations(),
        }
      : null,
  }
}
