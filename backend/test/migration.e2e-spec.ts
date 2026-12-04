import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { Client } from 'pg'
import { assertTestDatabase } from './global-setup.ts'
import { TABLES } from './tables.ts'

/**
 * The venues migration (V2.2, D125) only adds. It runs here on a database
 * holding today's kinds of data, built from the migrations before it, and
 * must leave every existing table exactly as it was: the same rows, the same
 * columns, the same rules. It also runs on an empty database.
 *
 * Each case uses a database of its own, made and dropped here, so the
 * shared test database is not touched.
 */

const VENUES_MIGRATION = '20261204160124_venues'
const MIGRATIONS = path.join(import.meta.dirname, '../prisma/migrations')

/** The tables that existed before venues, with the column to sort them by. */
const EXISTING_TABLES: Record<string, string> = {
  User: 'id',
  Session: 'id',
  EmailToken: 'id',
  Notification: 'id',
  Event: 'id',
  EventMembership: '"eventId", "userId"',
  EventInvitation: 'id',
  Guest: 'id',
  UnknownRsvp: 'id',
  RsvpSettings: '"eventId"',
  MessageTemplate: '"eventId"',
  MessageSend: 'id',
  EventTable: 'id',
  VenueObject: '"eventId", id',
}

const VENUE_TABLES = [
  'Organization',
  'OrganizationMember',
  'OrganizationInvitation',
  'VenueSpace',
  'LayoutTemplate',
  'TemplateTable',
  'TemplateObject',
  'VenueEvent',
  'ClientInvitation',
  'ClientInvitationLink',
  'ClientTeamMember',
  'ClientTeamInvitation',
  'VenueNotice',
  'VenueNoticeRead',
]

function migrationNames(): string[] {
  return readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
}

function migrationSql(name: string): string {
  return readFileSync(path.join(MIGRATIONS, name, 'migration.sql'), 'utf8')
}

function urlFor(database: string): string {
  const url = new URL(assertTestDatabase(process.env['TEST_DATABASE_URL']))
  url.pathname = `/${database}`
  return url.toString()
}

async function connect(url: string): Promise<Client> {
  const client = new Client({ connectionString: url })
  await client.connect()
  return client
}

/** A fresh, empty database whose name ends in _test, as every test one. */
async function freshDatabase(name: string): Promise<Client> {
  const admin = await connect(
    assertTestDatabase(process.env['TEST_DATABASE_URL']),
  )
  try {
    await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`)
    await admin.query(`CREATE DATABASE "${name}"`)
  } finally {
    await admin.end()
  }
  return connect(urlFor(name))
}

async function dropDatabase(name: string): Promise<void> {
  const admin = await connect(
    assertTestDatabase(process.env['TEST_DATABASE_URL']),
  )
  try {
    await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`)
  } finally {
    await admin.end()
  }
}

/** Today's kinds of data: an event with all it can hold, its people, notices. */
const TODAY_DATA = `
INSERT INTO "User" (id, name, email, "passwordHash", "isSuperUser", "emailVerifiedAt") VALUES
  ('00000000-0000-4000-8000-000000000001', 'Dana Levi', 'dana@example.com', 'hash-1', false, '2026-10-01T10:00:00Z'),
  ('00000000-0000-4000-8000-000000000002', 'Ana Souza', 'ana@example.com', 'hash-2', false, NULL),
  ('00000000-0000-4000-8000-000000000003', 'Super', 'super@example.com', 'hash-3', true, '2026-10-01T10:00:00Z');
INSERT INTO "Session" (id, "tokenHash", "userId", "expiresAt") VALUES
  ('00000000-0000-4000-8000-000000000011', 'session-hash', '00000000-0000-4000-8000-000000000001', '2027-01-01T00:00:00Z');
INSERT INTO "EmailToken" (id, "userId", kind, "tokenHash", "expiresAt") VALUES
  ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000002', 'VERIFY_EMAIL', 'email-hash', '2027-01-01T00:00:00Z');
INSERT INTO "Event" (id, name, "startsAt", "timeZone", "maxAttendees", "defaultAllowedAttendees", "rsvpLanguage", country, location, "rsvpSlug", "roomWidth", "roomDepth", "layoutVersion") VALUES
  ('00000000-0000-4000-8000-000000000101', 'Levi Wedding', '2027-06-01T17:00:00Z', 'Asia/Jerusalem', 200, 2, 'he', 'IL', 'Tel Aviv', 'levi-wedding', 2400, 1800, 3),
  ('00000000-0000-4000-8000-000000000102', 'Festa da Ana', '2026-01-10T20:00:00Z', 'America/Sao_Paulo', 80, 1, 'pt', 'BR', NULL, 'festa-ana', 2000, 1500, 0);
INSERT INTO "EventMembership" ("eventId", "userId", role) VALUES
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'OWNER'),
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000002', 'VIEWER'),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000002', 'OWNER');
INSERT INTO "EventInvitation" (id, "eventId", email, role) VALUES
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000101', 'new@example.com', 'ADMIN');
INSERT INTO "EventTable" (id, "eventId", number, capacity, shape, x, y, rotation) VALUES
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000101', 1, 10, 'CIRCLE', 400, 300, 0),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000101', 2, 8, 'RECTANGLE', NULL, NULL, 90);
INSERT INTO "Guest" (id, "eventId", "firstName", "lastName", phone, "normalizedPhone", "allowedAttendees", "confirmedAttendees", "rsvpStatus", "tableId", "group", deleted) VALUES
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000101', 'Noa', 'Cohen', '050-000-0001', '+972500000001', 2, 2, 'APPROVED', '00000000-0000-4000-8000-000000000301', 'Family', false),
  ('00000000-0000-4000-8000-000000000402', '00000000-0000-4000-8000-000000000101', 'Avi', 'Mor', '050-000-0002', '+972500000002', 1, NULL, 'NO_RESPONSE', NULL, NULL, false),
  ('00000000-0000-4000-8000-000000000403', '00000000-0000-4000-8000-000000000101', 'Gil', 'Ben', '050-000-0003', '+972500000003', 3, 0, 'DECLINED', NULL, NULL, true);
INSERT INTO "UnknownRsvp" (id, "eventId", name, phone, "normalizedPhone", "rsvpStatus", "confirmedAttendees", "submittedAt") VALUES
  ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000101', 'Someone', '050-000-0009', '+972500000009', 'APPROVED', 1, '2026-11-01T10:00:00Z');
INSERT INTO "RsvpSettings" ("eventId", "welcomeMessage", "approvedMessage", "declinedMessage", "notSureMessage", "overlayOpacity", "calendarEnabled", "calendarTitle", "calendarDate", "calendarTime", "calendarLocation", "youtubeEnabled", "youtubeUrl") VALUES
  ('00000000-0000-4000-8000-000000000101', 'Welcome', 'Yay', 'Sorry', 'Maybe', 40, true, 'Levi Wedding', '2027-06-01', '20:00', 'Tel Aviv', false, '');
INSERT INTO "MessageTemplate" ("eventId", body) VALUES
  ('00000000-0000-4000-8000-000000000101', 'Hello {{rsvp_url}}');
INSERT INTO "MessageSend" (id, "eventId", "guestId", "sentById", "sentAt", message) VALUES
  ('00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000001', '2026-11-02T10:00:00Z', 'Hello');
INSERT INTO "VenueObject" ("eventId", id, kind, x, y, width, height, rotation, label, position) VALUES
  ('00000000-0000-4000-8000-000000000101', 'stage-1', 'STAGE', 1000, 100, 600, 300, 0, 'Stage', 0),
  ('00000000-0000-4000-8000-000000000101', 'bar-1', 'BAR', 200, 1500, 300, 100, 0, NULL, 1);
INSERT INTO "Notification" (id, "userId", kind, "eventId", "eventName", "actorName", role) VALUES
  ('00000000-0000-4000-8000-000000000701', '00000000-0000-4000-8000-000000000002', 'ACCESS_GRANTED', '00000000-0000-4000-8000-000000000101', 'Levi Wedding', 'Dana Levi', 'VIEWER');
`

/** Every row of every existing table, in a fixed order. */
async function existingRows(client: Client): Promise<Record<string, unknown>> {
  const rows: Record<string, unknown> = {}
  for (const [table, order] of Object.entries(EXISTING_TABLES)) {
    rows[table] = (
      await client.query(`SELECT * FROM "${table}" ORDER BY ${order}`)
    ).rows
  }
  return rows
}

/** The existing tables' columns, rules (constraints) and indexes. */
async function existingStructure(client: Client): Promise<unknown> {
  const tables = Object.keys(EXISTING_TABLES)
  const columns = await client.query(
    `SELECT table_name, column_name, data_type, udt_name, is_nullable, column_default
       FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ANY($1)
      ORDER BY table_name, column_name`,
    [tables],
  )
  const constraints = await client.query(
    `SELECT rel.relname AS table_name, con.conname, pg_get_constraintdef(con.oid) AS definition
       FROM pg_constraint con
       JOIN pg_class rel ON rel.oid = con.conrelid
       JOIN pg_namespace ns ON ns.oid = rel.relnamespace
      WHERE ns.nspname = 'public' AND rel.relname = ANY($1)
      ORDER BY rel.relname, con.conname`,
    [tables],
  )
  const indexes = await client.query(
    `SELECT tablename, indexname, indexdef FROM pg_indexes
      WHERE schemaname = 'public' AND tablename = ANY($1)
      ORDER BY tablename, indexname`,
    [tables],
  )
  const enums = await client.query(
    `SELECT t.typname, array_agg(e.enumlabel ORDER BY e.enumsortorder) AS labels
       FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid
      GROUP BY t.typname ORDER BY t.typname`,
  )
  const before = new Set([
    'EventRole',
    'RsvpStatus',
    'RsvpLanguage',
    'Country',
    'TableShape',
    'EmailTokenKind',
    'NotificationKind',
    'VenueObjectKind',
  ])
  return {
    columns: columns.rows,
    constraints: constraints.rows,
    indexes: indexes.rows,
    enums: enums.rows.filter((row: { typname: string }) =>
      before.has(row.typname),
    ),
  }
}

async function count(client: Client, table: string): Promise<number> {
  const result = await client.query<{ n: string }>(
    `SELECT count(*) AS n FROM "${table}"`,
  )
  return Number(result.rows[0]?.n)
}

/** The database's error code for a statement, or null when it worked. */
async function refusal(client: Client, sql: string): Promise<string | null> {
  try {
    await client.query('SAVEPOINT attempt')
    await client.query(sql)
    await client.query('RELEASE SAVEPOINT attempt')
    return null
  } catch (error) {
    await client.query('ROLLBACK TO SAVEPOINT attempt')
    return (error as { code?: string }).code ?? 'unknown'
  }
}

describe('the venues migration (D125)', () => {
  it('is the newest migration', () => {
    expect(migrationNames().at(-1)).toBe(VENUES_MIGRATION)
  })

  describe('on a database holding today’s data', () => {
    const name = 'event_planner_migration_today_test'
    let db: Client

    beforeAll(async () => {
      db = await freshDatabase(name)
      for (const migration of migrationNames()) {
        if (migration === VENUES_MIGRATION) {
          break
        }
        await db.query(migrationSql(migration))
      }
      await db.query(TODAY_DATA)
    })
    afterAll(async () => {
      await db.end()
      await dropDatabase(name)
    })

    it('leaves every existing table as it was, and every event personal', async () => {
      const rowsBefore = await existingRows(db)
      const structureBefore = await existingStructure(db)

      await db.query(migrationSql(VENUES_MIGRATION))

      expect(await existingRows(db)).toEqual(rowsBefore)
      expect(await existingStructure(db)).toEqual(structureBefore)
      // The data really was there to keep.
      expect(await count(db, 'Event')).toBe(2)
      expect(await count(db, 'Guest')).toBe(3)
      // Nothing is venue-managed: the events are personal.
      for (const table of VENUE_TABLES) {
        expect(await count(db, table), table).toBe(0)
      }
    })

    it('holds the venue rules itself', async () => {
      await db.query('BEGIN')
      try {
        await db.query(`
          INSERT INTO "Organization" (id, name) VALUES
            ('00000000-0000-4000-8000-000000000801', 'Grand Garden Hall'),
            ('00000000-0000-4000-8000-000000000802', 'Another Venue');
          INSERT INTO "VenueSpace" (id, "organizationId", name, address, "maxPeople", "timeZone") VALUES
            ('00000000-0000-4000-8000-000000000811', '00000000-0000-4000-8000-000000000801', 'Main Hall', 'Garden Road 1', 250, 'Asia/Jerusalem'),
            ('00000000-0000-4000-8000-000000000812', '00000000-0000-4000-8000-000000000802', 'Roof', 'Sky Street 2', 80, 'Asia/Jerusalem');
          INSERT INTO "VenueEvent" ("eventId", "organizationId", "spaceId") VALUES
            ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000801', '00000000-0000-4000-8000-000000000811');
        `)

        // A venue's event can't be in another venue's space.
        expect(
          await refusal(
            db,
            `INSERT INTO "VenueEvent" ("eventId", "organizationId", "spaceId") VALUES
              ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000801', '00000000-0000-4000-8000-000000000812')`,
          ),
        ).toBe('23503')
        // The lead is the accepted client, never an invitation.
        expect(
          await refusal(
            db,
            `INSERT INTO "ClientTeamInvitation" ("id", "eventId", email, role) VALUES
              ('00000000-0000-4000-8000-000000000901', '00000000-0000-4000-8000-000000000101', 'x@example.com', 'CLIENT_LEAD')`,
          ),
        ).toBe('23514')
        expect(
          await refusal(
            db,
            `INSERT INTO "ClientTeamInvitation" ("id", "eventId", email, role) VALUES
              ('00000000-0000-4000-8000-000000000902', '00000000-0000-4000-8000-000000000101', 'x@example.com', 'CLIENT_EDITOR')`,
          ),
        ).toBeNull()
        // A link is used exactly when it has a time of use, and expires after it was sent.
        expect(
          await refusal(
            db,
            `INSERT INTO "ClientInvitationLink" ("id", "eventId", email, "tokenHash", "sentAt", "expiresAt", status) VALUES
              ('00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000101', 'c@example.com', 'h1', '2026-12-01T00:00:00Z', '2026-12-08T00:00:00Z', 'USED')`,
          ),
        ).toBe('23514')
        expect(
          await refusal(
            db,
            `INSERT INTO "ClientInvitationLink" ("id", "eventId", email, "tokenHash", "sentAt", "expiresAt") VALUES
              ('00000000-0000-4000-8000-000000000912', '00000000-0000-4000-8000-000000000101', 'c@example.com', 'h2', '2026-12-08T00:00:00Z', '2026-12-01T00:00:00Z')`,
          ),
        ).toBe('23514')
        // A note longer than 300 characters is refused.
        expect(
          await refusal(
            db,
            `INSERT INTO "VenueNotice" ("id", "eventId", kind, note) VALUES
              ('00000000-0000-4000-8000-000000000921', '00000000-0000-4000-8000-000000000101', 'TABLE_REMOVED', repeat('a', 301))`,
          ),
        ).toBe('23514')
        // A space can't be deleted while an event is held in it.
        expect(
          await refusal(
            db,
            `DELETE FROM "VenueSpace" WHERE id = '00000000-0000-4000-8000-000000000811'`,
          ),
        ).toBe('23503')
        // Deleting the event takes its venue record with it, and nothing else.
        await db.query(
          `DELETE FROM "Event" WHERE id = '00000000-0000-4000-8000-000000000101'`,
        )
        expect(await count(db, 'VenueEvent')).toBe(0)
        expect(await count(db, 'ClientTeamInvitation')).toBe(0)
        expect(await count(db, 'VenueSpace')).toBe(2)
      } finally {
        await db.query('ROLLBACK')
      }
    })
  })

  it('runs with every migration on an empty database', async () => {
    const name = 'event_planner_migration_empty_test'
    const db = await freshDatabase(name)
    try {
      for (const migration of migrationNames()) {
        await db.query(migrationSql(migration))
      }
      for (const table of [...Object.keys(EXISTING_TABLES), ...VENUE_TABLES]) {
        expect(await count(db, table), table).toBe(0)
      }
      // Every table is emptied between tests, including any added later.
      const all = await db.query<{ table_name: string }>(
        `SELECT table_name FROM information_schema.tables
          WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
      )
      expect(all.rows.map((row) => row.table_name).sort()).toEqual(
        [...TABLES].sort(),
      )
    } finally {
      await db.end()
      await dropDatabase(name)
    }
  })
})
