/**
 * Loads a demo dataset, as the frontend's generator produces it, into the
 * TEST database, so the frontend's provider contract suite can run on the
 * real API (`npm run test:api` in frontend/). Reads the dataset as JSON on
 * standard input; writes the database id of each dataset id as JSON.
 *
 * Run with Node directly: node test/contract-seed.ts < state.json
 * It empties every table first and refuses any database but the test one.
 */
import { PrismaPg } from '@prisma/adapter-pg'
import argon2 from 'argon2'
import { createHash } from 'node:crypto'
import { randomUUID } from 'node:crypto'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import { assertTestDatabase } from './global-setup.ts'
import { TABLES } from './tables.ts'

/** The password of every seeded account. */
export const CONTRACT_PASSWORD = 'contract-password'

interface Row {
  [field: string]: unknown
}

interface DemoState {
  users: Row[]
  events: Row[]
  memberships: Row[]
  invitations: Row[]
  guests: Row[]
  unknownRsvps: Row[]
  rsvpSettings: Row[]
  messageTemplates: Row[]
  messageSends: Row[]
  tables: Row[]
  layouts: Row[]
  // Venues (V2.2); absent from a dataset without venues.
  organizations?: Row[]
  venueMembers?: Row[]
  venueMemberInvitations?: Row[]
  venueSpaces?: Row[]
  layoutTemplates?: Row[]
  venueEvents?: Row[]
  clientInvitationLinks?: Row[]
  clientTeam?: Row[]
  clientTeamInvitations?: Row[]
  venueNotices?: Row[]
}

async function readInput(): Promise<DemoState> {
  const chunks: Buffer[] = []
  for await (const chunk of process.stdin) {
    chunks.push(chunk as Buffer)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as DemoState
}

const date = (value: unknown) => (value ? new Date(value as string) : null)

try {
  process.loadEnvFile()
} catch {
  // CI provides the variables.
}
const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: assertTestDatabase(process.env['TEST_DATABASE_URL']),
  }),
})
const state = await readInput()
const ids = new Map<string, string>()
const id = (demoId: unknown): string => {
  const key = demoId as string
  if (!ids.has(key)) {
    ids.set(key, randomUUID())
  }
  return ids.get(key)!
}
const passwordHash = await argon2.hash(CONTRACT_PASSWORD)

await prisma.$executeRawUnsafe(
  `TRUNCATE ${TABLES.map((table) => `"${table}"`).join(', ')} CASCADE`,
)
await prisma.user.createMany({
  data: state.users.map((user) => ({
    id: id(user['id']),
    name: user['name'] as string,
    email: user['email'] as string,
    passwordHash,
    isSuperUser: user['isSuperUser'] as boolean,
  })),
})
await prisma.event.createMany({
  data: state.events.map((event) => ({
    id: id(event['id']),
    name: event['name'] as string,
    startsAt: new Date(event['startsAt'] as string),
    timeZone: event['timeZone'] as string,
    maxAttendees: event['maxAttendees'] as number,
    defaultAllowedAttendees: event['defaultAllowedAttendees'] as number,
    rsvpLanguage: event['rsvpLanguage'] as 'en' | 'he',
    location: (event['location'] as string | null) ?? null,
    rsvpTitle: (event['rsvpTitle'] as string | null) ?? null,
    rsvpSlug: event['rsvpSlug'] as string,
  })),
})
await prisma.eventMembership.createMany({
  data: state.memberships.map((membership) => ({
    eventId: id(membership['eventId']),
    userId: id(membership['userId']),
    role: membership['role'] as 'OWNER' | 'ADMIN' | 'VIEWER',
  })),
})
await prisma.eventInvitation.createMany({
  data: state.invitations.map((invitation) => ({
    id: id(invitation['id']),
    eventId: id(invitation['eventId']),
    email: invitation['email'] as string,
    role: invitation['role'] as 'OWNER' | 'ADMIN' | 'VIEWER',
  })),
})
const placements = new Map(
  state.layouts.flatMap((layout) =>
    (layout['placements'] as Row[]).map((placement) => [
      placement['tableId'] as string,
      placement,
    ]),
  ),
)
await prisma.eventTable.createMany({
  data: state.tables.map((table) => {
    const placement = placements.get(table['id'] as string)
    return {
      id: id(table['id']),
      eventId: id(table['eventId']),
      number: table['number'] as number,
      capacity: table['capacity'] as number,
      shape: table['shape'] as 'CIRCLE' | 'RECTANGLE' | 'SQUARE',
      x: (placement?.['x'] as number | undefined) ?? null,
      y: (placement?.['y'] as number | undefined) ?? null,
      rotation: (placement?.['rotation'] as number | undefined) ?? 0,
    }
  }),
})
for (const layout of state.layouts) {
  await prisma.event.update({
    where: { id: id(layout['eventId']) },
    data: {
      roomWidth: layout['roomWidth'] as number,
      roomDepth: layout['roomDepth'] as number,
      floorImageTransparency: layout['floorImageTransparency'] as number,
      floorImageZoom: layout['floorImageZoom'] as number,
      floorImageRotation: layout['floorImageRotation'] as number,
      layoutVersion: layout['version'] as number,
    },
  })
}
await prisma.venueObject.createMany({
  data: state.layouts.flatMap((layout) =>
    (layout['objects'] as Row[]).map((object, position) => ({
      eventId: id(layout['eventId']),
      id: object['id'] as string,
      kind: object['kind'] as
        | 'WALL'
        | 'STAGE'
        | 'BAR'
        | 'STAIRS'
        | 'FOOD_STATION'
        | 'ENTRANCE'
        | 'PLANT',
      x: object['x'] as number,
      y: object['y'] as number,
      width: object['width'] as number,
      height: object['height'] as number,
      rotation: object['rotation'] as number,
      label: (object['label'] as string | null) ?? null,
      position,
    })),
  ),
})
await prisma.guest.createMany({
  data: state.guests.map((guest) => ({
    id: id(guest['id']),
    eventId: id(guest['eventId']),
    firstName: guest['firstName'] as string,
    lastName: guest['lastName'] as string,
    invitationName: (guest['invitationName'] as string | null) ?? null,
    phone: guest['phone'] as string,
    normalizedPhone: guest['normalizedPhone'] as string,
    allowedAttendees: guest['allowedAttendees'] as number,
    confirmedAttendees: (guest['confirmedAttendees'] as number | null) ?? null,
    rsvpStatus: guest['rsvpStatus'] as
      'NO_RESPONSE' | 'APPROVED' | 'NOT_SURE' | 'DECLINED',
    invitationSentCount: guest['invitationSentCount'] as number,
    lastInvitationSentAt: date(guest['lastInvitationSentAt']),
    lastRsvpResponseAt: date(guest['lastRsvpResponseAt']),
    tableId: guest['tableId'] ? id(guest['tableId']) : null,
    group: (guest['group'] as string | null) ?? null,
    deleted: guest['deleted'] as boolean,
  })),
})
await prisma.unknownRsvp.createMany({
  data: state.unknownRsvps.map((unknown) => ({
    id: id(unknown['id']),
    eventId: id(unknown['eventId']),
    name: unknown['name'] as string,
    phone: unknown['phone'] as string,
    normalizedPhone: unknown['normalizedPhone'] as string,
    rsvpStatus: unknown['rsvpStatus'] as 'APPROVED' | 'NOT_SURE' | 'DECLINED',
    confirmedAttendees:
      (unknown['confirmedAttendees'] as number | null) ?? null,
    submittedAt: new Date(unknown['submittedAt'] as string),
    rejectedAt: date(unknown['rejectedAt']),
  })),
})
await prisma.rsvpSettings.createMany({
  data: state.rsvpSettings.map((settings) => {
    const calendar = settings['calendar'] as Row
    const youtube = settings['youtube'] as Row
    return {
      eventId: id(settings['eventId']),
      welcomeMessage: settings['welcomeMessage'] as string,
      approvedMessage: settings['approvedMessage'] as string,
      declinedMessage: settings['declinedMessage'] as string,
      notSureMessage: settings['notSureMessage'] as string,
      // Demo pictures are not files; the seeded events have none.
      backgroundImageKey: null,
      overlayOpacity: settings['overlayOpacity'] as number,
      imageZoom: settings['imageZoom'] as number,
      imagePositionX: settings['imagePositionX'] as number,
      imagePositionY: settings['imagePositionY'] as number,
      calendarEnabled: calendar['enabled'] as boolean,
      calendarTitle: calendar['title'] as string,
      calendarDate: calendar['date'] as string,
      calendarTime: calendar['time'] as string,
      calendarLocation: calendar['location'] as string,
      youtubeEnabled: youtube['enabled'] as boolean,
      youtubeUrl: youtube['url'] as string,
    }
  }),
})
await prisma.messageTemplate.createMany({
  data: state.messageTemplates.map((template) => ({
    eventId: id(template['eventId']),
    body: template['body'] as string,
  })),
})
await prisma.messageSend.createMany({
  data: state.messageSends.map((send) => ({
    id: id(send['id']),
    eventId: id(send['eventId']),
    guestId: id(send['guestId']),
    sentAt: new Date(send['sentAt'] as string),
    message: send['message'] as string,
  })),
})
await seedVenues()
await prisma.$disconnect()
process.stdout.write(JSON.stringify(Object.fromEntries(ids)))

/**
 * The demo's venues (V2.2, D125): the same sample venue the demo shows, so
 * the venue contract runs on the same data on both providers. Pictures are
 * left out, as for the events. A link's token is stored only as its hash,
 * as the server does; the dataset keeps the token, so a test can open it.
 */
async function seedVenues(): Promise<void> {
  const DAY_MS = 24 * 60 * 60 * 1000
  const text = (value: unknown) => (value as string | null | undefined) ?? null
  await prisma.organization.createMany({
    data: (state.organizations ?? []).map((organization) => ({
      id: id(organization['id']),
      name: organization['name'] as string,
      defaultLanguage: organization['defaultLanguage'] as 'en' | 'he' | 'pt',
      contactEmail: text(organization['contactEmail']),
      contactPhone: text(organization['contactPhone']),
    })),
  })
  await prisma.organizationMember.createMany({
    data: (state.venueMembers ?? []).map((member) => ({
      organizationId: id(member['organizationId']),
      userId: id(member['userId']),
      role: member['role'] as 'VENUE_OWNER' | 'VENUE_MANAGER',
      since: date(member['since']) ?? new Date(),
    })),
  })
  await prisma.organizationInvitation.createMany({
    data: (state.venueMemberInvitations ?? []).map((invitation) => ({
      organizationId: id(invitation['organizationId']),
      email: invitation['email'] as string,
      role: invitation['role'] as 'VENUE_OWNER' | 'VENUE_MANAGER',
      sentAt: new Date(invitation['sentAt'] as string),
    })),
  })
  await prisma.venueSpace.createMany({
    data: (state.venueSpaces ?? []).map((space) => ({
      id: id(space['id']),
      organizationId: id(space['organizationId']),
      name: space['name'] as string,
      address: space['address'] as string,
      maxPeople: space['maxPeople'] as number,
      maxTables: (space['maxTables'] as number | null) ?? null,
      timeZone: space['timeZone'] as string,
      archived: space['archived'] as boolean,
    })),
  })
  for (const template of state.layoutTemplates ?? []) {
    await prisma.layoutTemplate.create({
      data: {
        id: id(template['id']),
        spaceId: id(template['spaceId']),
        name: template['name'] as string,
        roomWidth: template['roomWidth'] as number,
        roomDepth: template['roomDepth'] as number,
        floorImageTransparency: template['floorImageTransparency'] as number,
        floorImageZoom: template['floorImageZoom'] as number,
        floorImageRotation: template['floorImageRotation'] as number,
        version: template['version'] as number,
        updatedAt: new Date(template['updatedAt'] as string),
        archived: template['archived'] as boolean,
        tables: {
          create: (template['tables'] as Row[]).map((table) => ({
            number: table['number'] as number,
            capacity: table['capacity'] as number,
            shape: table['shape'] as 'CIRCLE' | 'RECTANGLE' | 'SQUARE',
            x: (table['x'] as number | null) ?? null,
            y: (table['y'] as number | null) ?? null,
            rotation: table['rotation'] as number,
          })),
        },
        objects: {
          create: (template['objects'] as Row[]).map((object, position) => ({
            id: object['id'] as string,
            kind: object['kind'] as
              | 'WALL'
              | 'STAGE'
              | 'BAR'
              | 'STAIRS'
              | 'FOOD_STATION'
              | 'ENTRANCE'
              | 'PLANT',
            x: object['x'] as number,
            y: object['y'] as number,
            width: object['width'] as number,
            height: object['height'] as number,
            rotation: object['rotation'] as number,
            label: text(object['label']),
            position,
          })),
        },
      },
    })
  }
  for (const venueEvent of state.venueEvents ?? []) {
    const client = venueEvent['client'] as Row | null
    await prisma.venueEvent.create({
      data: {
        eventId: id(venueEvent['eventId']),
        organizationId: id(venueEvent['organizationId']),
        spaceId: id(venueEvent['spaceId']),
        templateId: venueEvent['templateId']
          ? id(venueEvent['templateId'])
          : null,
        client: client
          ? {
              create: {
                name: client['name'] as string,
                email: client['email'] as string,
                sentAt: new Date(client['sentAt'] as string),
                acceptedAt: date(client['acceptedAt']),
                sentById: client['sentBy'] ? id(client['sentBy']) : null,
                timesSent: (client['timesSent'] as number | undefined) ?? 1,
              },
            }
          : undefined,
      },
    })
  }
  await prisma.clientInvitationLink.createMany({
    data: (state.clientInvitationLinks ?? []).map((link) => {
      const sentAt = new Date(link['sentAt'] as string)
      const status = link['status'] as 'OPEN' | 'USED' | 'REVOKED'
      return {
        eventId: id(link['eventId']),
        email: link['email'] as string,
        tokenHash: createHash('sha256')
          .update(link['token'] as string)
          .digest('hex'),
        sentAt,
        expiresAt: new Date(sentAt.getTime() + 7 * DAY_MS),
        status,
        usedAt: status === 'USED' ? sentAt : null,
      }
    }),
  })
  await prisma.clientTeamMember.createMany({
    data: (state.clientTeam ?? []).map((member) => ({
      eventId: id(member['eventId']),
      userId: id(member['userId']),
      role: member['role'] as 'CLIENT_LEAD' | 'CLIENT_EDITOR' | 'CLIENT_VIEWER',
      since: new Date(member['since'] as string),
    })),
  })
  await prisma.clientTeamInvitation.createMany({
    data: (state.clientTeamInvitations ?? []).map((invitation) => ({
      eventId: id(invitation['eventId']),
      email: invitation['email'] as string,
      role: invitation['role'] as 'CLIENT_EDITOR' | 'CLIENT_VIEWER',
      sentAt: new Date(invitation['sentAt'] as string),
    })),
  })
  for (const notice of state.venueNotices ?? []) {
    const note = text(notice['note'])
    await prisma.venueNotice.create({
      data: {
        id: id(notice['id']),
        eventId: id(notice['eventId']),
        kind: notice['kind'] as
          'TABLE_REMOVED' | 'TABLE_OVER_CAPACITY' | 'DETAILS_CHANGED',
        tableId: notice['tableId'] ? id(notice['tableId']) : null,
        tableNumber: (notice['tableNumber'] as number | null) ?? null,
        parties: notice['parties'] as number,
        people: notice['people'] as number,
        guestIds: (notice['guestIds'] as string[]).map(id),
        changes: notice['changes'] as ('date' | 'address' | 'maxAttendees')[],
        note: note === '' ? null : note,
        actorName: text(notice['actorName']),
        createdAt: new Date(notice['createdAt'] as string),
        handledAt: date(notice['handledAt']),
        reads: {
          create: (notice['readBy'] as string[]).map((userId) => ({
            userId: id(userId),
          })),
        },
      },
    })
  }
}
