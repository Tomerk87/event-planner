import { isEventPast } from '../domain/eventTime.ts'
import type { Event } from '../domain/models.ts'
import {
  invitationExpiresAt,
  venueEventStatus,
  type ClientInvitation,
  type LayoutTemplate,
  type VenueEventStatus,
  type VenueSpace,
} from '../domain/venues.ts'
import type {
  ClientInvitation as ClientInvitationRow,
  LayoutTemplate as TemplateRow,
  TemplateObject as TemplateObjectRow,
  TemplateTable as TemplateTableRow,
  VenueSpace as SpaceRow,
} from '../generated/prisma/client.ts'
import { toEvent } from '../prisma/mappers.ts'
import type { PrismaService } from '../prisma/prisma.service.ts'
import { imageUrl } from '../storage/image-storage.ts'

/** Stored venue records as the shared rules and the pages see them (D125). */

export function toSpace(row: SpaceRow): VenueSpace {
  return {
    id: row.id,
    organizationId: row.organizationId,
    name: row.name,
    address: row.address,
    maxPeople: row.maxPeople,
    maxTables: row.maxTables,
    timeZone: row.timeZone,
    photo: row.photoKey ? imageUrl(row.photoKey) : null,
    archived: row.archived,
  }
}

export type TemplateWithParts = TemplateRow & {
  tables: TemplateTableRow[]
  objects: TemplateObjectRow[]
}

/** What to read with a template, for `toTemplate`. */
export const TEMPLATE_PARTS = {
  tables: { orderBy: { number: 'asc' } },
  objects: { orderBy: { position: 'asc' } },
} as const

export function toTemplate(row: TemplateWithParts): LayoutTemplate {
  return {
    id: row.id,
    spaceId: row.spaceId,
    name: row.name,
    roomWidth: row.roomWidth,
    roomDepth: row.roomDepth,
    tables: [...row.tables]
      .sort((a, b) => a.number - b.number)
      .map((table) => ({
        number: table.number,
        capacity: table.capacity,
        shape: table.shape,
        x: table.x,
        y: table.y,
        rotation: table.rotation,
      })),
    objects: [...row.objects]
      .sort((a, b) => a.position - b.position)
      .map((object) => ({
        id: object.id,
        kind: object.kind,
        x: object.x,
        y: object.y,
        width: object.width,
        height: object.height,
        rotation: object.rotation,
        label: object.label,
      })),
    floorImage: row.floorImageKey ? imageUrl(row.floorImageKey) : null,
    floorImageTransparency: row.floorImageTransparency,
    floorImageZoom: row.floorImageZoom,
    floorImageRotation: row.floorImageRotation,
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
    archived: row.archived,
  }
}

export function toClientInvitation(row: ClientInvitationRow): ClientInvitation {
  return {
    name: row.name,
    email: row.email,
    sentAt: row.sentAt.toISOString(),
    acceptedAt: row.acceptedAt?.toISOString() ?? null,
    sentBy: row.sentById,
    timesSent: row.timesSent,
  }
}

/** One of a venue's events, as My Events and a space's page show it (D115). */
export interface VenueEventSummary {
  event: Event
  space: { id: string; name: string }
  status: VenueEventStatus
  client: { name: string; email: string } | null
  invitationSentAt: string | null
  invitationExpiresAt: string | null
  confirmedAttendees: number
  isPast: boolean
  /** The template its plan was copied from, if any. */
  templateId: string | null
}

/** Upcoming first, soonest first; then past, most recent first (as the demo). */
export function byDate(a: VenueEventSummary, b: VenueEventSummary): number {
  return a.isPast === b.isPast
    ? (a.isPast ? -1 : 1) * a.event.startsAt.localeCompare(b.event.startsAt)
    : a.isPast
      ? 1
      : -1
}

/** A venue's events, optionally of one space, with what the venue sees of each. */
export async function venueEventSummaries(
  prisma: PrismaService,
  organizationId: string,
  options: { spaceId?: string; now?: Date } = {},
): Promise<VenueEventSummary[]> {
  const now = options.now ?? new Date()
  const rows = await prisma.venueEvent.findMany({
    where: {
      organizationId,
      ...(options.spaceId ? { spaceId: options.spaceId } : {}),
    },
    include: { event: true, space: true, client: true },
  })
  const confirmed = await prisma.guest.groupBy({
    by: ['eventId'],
    where: {
      eventId: { in: rows.map((row) => row.eventId) },
      deleted: false,
      rsvpStatus: 'APPROVED',
    },
    _sum: { confirmedAttendees: true },
  })
  const totals = new Map(
    confirmed.map((row) => [row.eventId, row._sum.confirmedAttendees ?? 0]),
  )
  return rows
    .map((row) => {
      const event = toEvent(row.event)
      const client = row.client ? toClientInvitation(row.client) : null
      return {
        event,
        space: { id: row.space.id, name: row.space.name },
        status: venueEventStatus({ client }, event, now),
        client: client && { name: client.name, email: client.email },
        invitationSentAt: client?.sentAt ?? null,
        invitationExpiresAt:
          client && client.acceptedAt === null
            ? invitationExpiresAt(client).toISOString()
            : null,
        confirmedAttendees: totals.get(row.eventId) ?? 0,
        isPast: isEventPast(event, now),
        templateId: row.templateId,
      }
    })
    .sort(byDate)
}
