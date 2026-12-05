import type TestAgent from 'supertest/lib/agent.js'
import {
  createEvent,
  createTestApp,
  resetDatabase,
  signUp,
  type TestApp,
} from './test-app.ts'

/**
 * A Super User on someone else's event (D128): an Owner's powers, without
 * the guests' personal details. No answer to them may hold a phone number,
 * an answer from an unknown phone, or the messages sent.
 */

let t: TestApp

beforeAll(async () => {
  t = await createTestApp()
})
afterAll(async () => {
  await t.close()
})
beforeEach(async () => {
  await resetDatabase(t.prisma)
})

const GUEST_PHONE = '+972 50-555-0101'
const UNKNOWN_PHONE = '+972 52-555-0202'
/** The digits a phone could show up as, in any format. */
const PHONE_DIGITS = ['5550101', '5550202']

/** Dana's event, with a seated guest, an answer from an unknown phone and a sent message. */
async function setUp() {
  const owner = t.browser()
  await signUp(owner, 'Dana Levi')
  const event = await createEvent(owner)
  const base = `/api/events/${event.id}`
  const guest = (
    await owner
      .post(`${base}/guests`)
      .send({
        firstName: 'Noa',
        lastName: 'Cohen',
        phone: GUEST_PHONE,
        allowedAttendees: 2,
      })
      .expect(201)
  ).body as { id: string }
  await t
    .browser()
    .post(`/api/public/rsvp/${event.rsvpSlug}`)
    .send({
      name: 'Noa Cohen',
      phone: GUEST_PHONE,
      status: 'APPROVED',
      attendees: 2,
    })
    .expect(200)
  await t
    .browser()
    .post(`/api/public/rsvp/${event.rsvpSlug}`)
    .send({
      name: 'Someone',
      phone: UNKNOWN_PHONE,
      status: 'APPROVED',
      attendees: 1,
    })
    .expect(200)
  const table = (
    await owner
      .post(`${base}/tables`)
      .send({ number: 1, capacity: 10, shape: 'CIRCLE' })
      .expect(201)
  ).body as { id: string }
  await owner
    .put(`${base}/guests/${guest.id}/table`)
    .send({ tableId: table.id })
    .expect(200)
  await owner.post(`${base}/messages/sends/${guest.id}`).expect(201)

  const superUser = t.browser()
  const account = await signUp(superUser, 'Support Person')
  await t.prisma.user.update({
    where: { id: account.id },
    data: { isSuperUser: true },
  })
  return { owner, superUser, account, event, base, guest, table }
}

function holdsNoPhone(body: unknown): void {
  const text = JSON.stringify(body).replace(/\D/g, '')
  for (const digits of PHONE_DIGITS) {
    expect(text).not.toContain(digits)
  }
}

async function forbidden(request: ReturnType<TestAgent['get']>) {
  const answer = await request.expect(403)
  expect(answer.body).toMatchObject({ code: 'FORBIDDEN' })
}

describe('a Super User on someone else’s event (D128)', () => {
  it('sees the event as SUPER_USER, and its guests without phones', async () => {
    const { superUser, base, event } = await setUp()
    const info = await superUser.get(base).expect(200)
    expect(info.body).toMatchObject({ role: 'SUPER_USER' })
    const listed = await superUser.get('/api/events').expect(200)
    expect(
      (listed.body as { event: { id: string }; role: string }[]).find(
        (summary) => summary.event.id === event.id,
      )?.role,
    ).toBe('SUPER_USER')

    const guests = await superUser.get(`${base}/guests`).expect(200)
    expect(guests.body).toMatchObject([
      { firstName: 'Noa', lastName: 'Cohen', phone: '', normalizedPhone: '' },
    ])
    holdsNoPhone(guests.body)
    const page = await superUser
      .get(`${base}/guests/search`)
      .query({ page: 1, size: 25 })
      .expect(200)
    holdsNoPhone(page.body)
  })

  it('can’t find a guest by searching for their phone', async () => {
    const { owner, superUser, base } = await setUp()
    const search = { page: 1, size: 25, q: '0555010' }
    const asOwner = await owner
      .get(`${base}/guests/search`)
      .query(search)
      .expect(200)
    expect(asOwner.body.total).toBe(1)
    const asSuper = await superUser
      .get(`${base}/guests/search`)
      .query(search)
      .expect(200)
    expect(asSuper.body.total).toBe(0)
  })

  it('is refused the unknown answers, the message history and the full guest list', async () => {
    const { superUser, base, guest } = await setUp()
    await forbidden(superUser.get(`${base}/unknown-guests`))
    await forbidden(superUser.get(`${base}/unknown-guests/rejected`))
    await forbidden(superUser.get(`${base}/messages/sends`))
    await forbidden(
      superUser.get(`${base}/messages/values`).query({ guestId: guest.id }),
    )
    await forbidden(superUser.get(`${base}/messages/preview/${guest.id}`))
    await forbidden(
      superUser.post(`${base}/guests/export`).send({
        format: 'csv',
        labels: { headings: {}, statuses: {} },
        sheetName: 'Guests',
        rightToLeft: false,
      }),
    )
  })

  it('gets a dashboard without the messages sent, and a seating list without phones', async () => {
    const { owner, superUser, base } = await setUp()
    const asOwner = await owner.get(`${base}/dashboard`).expect(200)
    const asSuper = await superUser.get(`${base}/dashboard`).expect(200)
    const kinds = (body: { recentActivity: { kind: string }[] }) =>
      body.recentActivity.map((entry) => entry.kind)
    expect(kinds(asOwner.body).length).toBeGreaterThan(
      kinds(asSuper.body).length,
    )
    expect(asSuper.body.metrics).toEqual(asOwner.body.metrics)
    holdsNoPhone(asSuper.body)

    const seating = await superUser
      .post(`${base}/tables/export`)
      .send({
        format: 'csv',
        headings: {
          firstName: 'First',
          lastName: 'Last',
          invitationName: 'Invitation',
          phone: 'Phone',
          confirmedAttendees: 'Attendees',
          tableNumber: 'Table',
        },
        sheetName: 'Seating',
        rightToLeft: false,
      })
      .expect(200)
    const csv = seating.text
    expect(csv).toContain('Noa')
    expect(csv).not.toContain('Phone')
    for (const digits of PHONE_DIGITS) {
      expect(csv.replace(/\D/g, '')).not.toContain(digits)
    }
  })

  it('still does what an Owner does with the event', async () => {
    const { superUser, base, guest, table } = await setUp()
    await superUser
      .put(`${base}/guests/${guest.id}/table`)
      .send({ tableId: null })
      .expect(200)
      .expect((answer) => holdsNoPhone(answer.body))
    await superUser
      .put(`${base}/tables/${table.id}`)
      .send({ number: 2, capacity: 12, shape: 'SQUARE' })
      .expect(200)
    await superUser
      .post(`${base}/permissions/invitations`)
      .send({ email: 'helper@example.com', role: 'OWNER' })
      .expect(201)
    await superUser
      .post(`${base}/duplicate`)
      .send({ name: 'Copy', startsAt: '2033-01-01T18:00:00.000Z' })
      .expect(201)
    await superUser.delete(base).expect(204)
  })

  it('keeps their own role, with every detail, on an event they’re a member of', async () => {
    const { owner, superUser, account, base } = await setUp()
    await owner
      .post(`${base}/permissions/invitations`)
      .send({ email: account.email, role: 'ADMIN' })
      .expect(201)
    const info = await superUser.get(base).expect(200)
    expect(info.body).toMatchObject({ role: 'ADMIN' })
    const guests = await superUser.get(`${base}/guests`).expect(200)
    expect(guests.body[0].phone).not.toBe('')
    await superUser.get(`${base}/messages/sends`).expect(200)
  })
})
