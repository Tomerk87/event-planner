import { DomainError } from '../src/domain/errors.ts'
import { createVenue } from '../src/venues/create-venue.ts'
import {
  CREATE_VENUE_USAGE,
  runCreateVenue,
} from '../src/venues/create-venue-command.ts'
import {
  CapturingMailer,
  createTestApp,
  EMAIL_ON,
  resetDatabase,
  signUp,
  type TestApp,
} from './test-app.ts'

/**
 * Venues on the server (V2.2). Phase 33: the switch. Later phases add the
 * venue routes, each closed while it is off.
 */
describe('the venues switch (VENUES_ENABLED, D116)', () => {
  let off: TestApp
  let on: TestApp

  beforeAll(async () => {
    off = await createTestApp()
    on = await createTestApp({ venuesEnabled: true })
  })
  afterAll(async () => {
    await Promise.all([off.close(), on.close()])
  })

  it('is off by default, and says so to the frontend', async () => {
    const features = await off.browser().get('/api/system/features').expect(200)
    expect((features.body as { venues: boolean }).venues).toBe(false)
  })

  it('closes the venue routes while off, even to a signed-in user', async () => {
    await resetDatabase(off.prisma)
    const browser = off.browser()
    await signUp(browser, 'Dana Levi')
    for (const path of ['/api/venues', '/api/venues/not-an-id/team']) {
      const answer = await browser.get(path).expect(404)
      expect(answer.body).toMatchObject({ code: 'NOT_FOUND' })
    }
  })

  it('tells the frontend when venues are on', async () => {
    const features = await on.browser().get('/api/system/features').expect(200)
    expect((features.body as { venues: boolean }).venues).toBe(true)
  })
})

describe('creating a venue (npm run create-venue)', () => {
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

  async function codeOf(action: Promise<unknown>): Promise<string> {
    try {
      await action
      return 'NO_ERROR'
    } catch (error) {
      return error instanceof DomainError ? error.code : 'OTHER'
    }
  }

  it('makes an existing account the venue’s Owner', async () => {
    const owner = await signUp(t.browser(), 'Dana Levi')
    const { organizationId } = await createVenue(t.prisma, {
      name: '  Grand Garden Hall ',
      ownerEmail: owner.email.toUpperCase(),
      defaultLanguage: 'he',
    })
    const organization = await t.prisma.organization.findUniqueOrThrow({
      where: { id: organizationId },
      include: { members: true, spaces: true },
    })
    expect(organization).toMatchObject({
      name: 'Grand Garden Hall',
      defaultLanguage: 'he',
      contactEmail: null,
    })
    expect(organization.members).toMatchObject([
      { userId: owner.id, role: 'VENUE_OWNER' },
    ])
    expect(organization.spaces).toEqual([])
  })

  it('adds two spaces and a layout of ten round tables for a sample venue', async () => {
    const owner = await signUp(t.browser(), 'Dana Levi')
    const { organizationId } = await createVenue(t.prisma, {
      name: 'Sample Hall',
      ownerEmail: owner.email,
      sample: true,
    })
    const spaces = await t.prisma.venueSpace.findMany({
      where: { organizationId },
      include: { templates: { include: { tables: true, objects: true } } },
      orderBy: { name: 'asc' },
    })
    expect(spaces.map((space) => space.name)).toEqual(['Garden', 'Main Hall'])
    const [template] = spaces[1]!.templates
    expect(template?.name).toBe('Wedding Rounds')
    expect(template?.tables).toHaveLength(10)
    expect(template?.objects.map((object) => object.kind)).toEqual(['STAGE'])
  })

  it('needs an account, a name, and no second venue of that name', async () => {
    const owner = await signUp(t.browser(), 'Dana Levi')
    expect(
      await codeOf(
        createVenue(t.prisma, {
          name: 'Hall',
          ownerEmail: 'nobody@example.com',
        }),
      ),
    ).toBe('ACCOUNT_NOT_FOUND')
    expect(
      await codeOf(
        createVenue(t.prisma, { name: ' ', ownerEmail: owner.email }),
      ),
    ).toBe('VALIDATION')
    await createVenue(t.prisma, { name: 'Hall', ownerEmail: owner.email })
    expect(
      await codeOf(
        createVenue(t.prisma, { name: 'Hall', ownerEmail: owner.email }),
      ),
    ).toBe('ALREADY_MEMBER')
    expect(await t.prisma.organization.count()).toBe(1)
  })

  it('says what it did, or what is wrong, as npm run create-venue', async () => {
    const owner = await signUp(t.browser(), 'Dana Levi')
    const run = async (args: string[], production = false) => {
      const out: string[] = []
      const code = await runCreateVenue(args, {
        prisma: t.prisma,
        production,
        log: (line) => out.push(`log: ${line}`),
        error: (line) => out.push(`error: ${line}`),
      })
      return { code, out }
    }
    const usage = { code: 1, out: [`error: ${CREATE_VENUE_USAGE}`] }
    expect(await run([])).toEqual(usage)
    expect(await run(['--name', 'Hall'])).toEqual(usage)
    expect(
      await run(['--name', 'Hall', '--owner', owner.email, '--language', 'fr']),
    ).toEqual(usage)
    expect(await run(['--bad'])).toEqual(usage)
    expect(
      await run(['--name', 'Hall', '--owner', owner.email, '--sample'], true),
    ).toEqual({
      code: 1,
      out: [
        'error: --sample is for trying venues locally, not for production.',
      ],
    })
    expect(
      await run(['--name', 'Hall', '--owner', 'nobody@example.com']),
    ).toEqual({
      code: 1,
      out: [
        'error: No account with the email nobody@example.com. Sign up first.',
      ],
    })
    expect(await run(['--name', ' ', '--owner', owner.email])).toEqual({
      code: 1,
      out: ['error: The venue name must be 1 to 80 characters.'],
    })

    const created = await run([
      '--name',
      ' Hall ',
      '--owner',
      owner.email,
      '--language',
      'pt',
    ])
    expect(created.code).toBe(0)
    expect(created.out[0]).toMatch(
      new RegExp(
        `^log: Created the venue "Hall" \\(.+\\) with ${owner.email} as its Owner\\.$`,
      ),
    )
    expect(await run(['--name', 'Hall', '--owner', owner.email])).toEqual({
      code: 1,
      out: [`error: ${owner.email} already has a venue named "Hall".`],
    })
    expect(
      (await t.prisma.organization.findFirstOrThrow()).defaultLanguage,
    ).toBe('pt')
  })
})

describe('the venue workspace and team (Phase 35)', () => {
  let t: TestApp
  let mailer: CapturingMailer

  beforeAll(async () => {
    mailer = new CapturingMailer()
    t = await createTestApp(
      {
        venuesEnabled: true,
        email: { ...EMAIL_ON, perAddressPerHour: 1000 },
      },
      { mailer },
    )
  })
  afterAll(async () => {
    await t.close()
  })
  beforeEach(async () => {
    await resetDatabase(t.prisma)
    mailer.sent.length = 0
  })

  /** A signed-in account, verified, as most of these people are. */
  async function person(name: string) {
    const browser = t.browser()
    const account = await signUp(browser, name)
    await t.prisma.user.update({
      where: { id: account.id },
      data: { emailVerifiedAt: new Date() },
    })
    return { browser, ...account }
  }

  /** Grand Garden Hall, with Dana as its Owner and Noa as a Manager. */
  async function venue() {
    const owner = await person('Dana Levi')
    const manager = await person('Noa Barak')
    const stranger = await person('Sam Stone')
    const { organizationId } = await createVenue(t.prisma, {
      name: 'Grand Garden Hall',
      ownerEmail: owner.email,
    })
    await t.prisma.organizationMember.create({
      data: { organizationId, userId: manager.id, role: 'VENUE_MANAGER' },
    })
    const other = await createVenue(t.prisma, {
      name: 'Seaside Terrace',
      ownerEmail: stranger.email,
    })
    return {
      owner,
      manager,
      stranger,
      org: organizationId,
      other: other.organizationId,
    }
  }

  const settings = {
    name: 'Grand Garden Hall & Gardens',
    defaultLanguage: 'he',
    contactEmail: ' Hello@Example.com ',
    contactPhone: '',
  }

  it('lists each person’s venues, by name, with their role', async () => {
    const { owner, manager, stranger } = await venue()
    const names = async (browser: typeof owner.browser) =>
      (
        (await browser.get('/api/venues').expect(200)).body as {
          organization: { name: string }
          role: string
        }[]
      ).map((w) => [w.organization.name, w.role])
    expect(await names(owner.browser)).toEqual([
      ['Grand Garden Hall', 'VENUE_OWNER'],
    ])
    expect(await names(manager.browser)).toEqual([
      ['Grand Garden Hall', 'VENUE_MANAGER'],
    ])
    expect(await names(stranger.browser)).toEqual([
      ['Seaside Terrace', 'VENUE_OWNER'],
    ])
    await t.browser().get('/api/venues').expect(401)
  })

  it('answers "not found" for another venue, an unknown one and a malformed id', async () => {
    const { owner, stranger, org, other } = await venue()
    for (const path of [
      `/api/venues/${other}`,
      `/api/venues/${other}/team`,
      '/api/venues/00000000-0000-4000-8000-000000000000',
      '/api/venues/not-an-id',
    ]) {
      const answer = await owner.browser.get(path).expect(404)
      expect(answer.body).toMatchObject({ code: 'NOT_FOUND' })
    }
    await stranger.browser.get(`/api/venues/${org}/team`).expect(404)
    await stranger.browser.put(`/api/venues/${org}`).send(settings).expect(404)
    await stranger.browser
      .post(`/api/venues/${org}/team/invitations`)
      .send({ email: 'x@example.com', role: 'VENUE_OWNER' })
      .expect(404)
  })

  it('saves the settings as the Owner only (D117)', async () => {
    const { owner, manager, org } = await venue()
    const refused = await manager.browser
      .put(`/api/venues/${org}`)
      .send(settings)
      .expect(403)
    expect(refused.body).toMatchObject({ code: 'FORBIDDEN' })
    const saved = await owner.browser
      .put(`/api/venues/${org}`)
      .send(settings)
      .expect(200)
    expect(saved.body).toEqual({
      id: org,
      name: 'Grand Garden Hall & Gardens',
      defaultLanguage: 'he',
      contactEmail: 'hello@example.com',
      contactPhone: null,
    })
    const tooLong = await owner.browser
      .put(`/api/venues/${org}`)
      .send({ ...settings, name: 'x'.repeat(81) })
      .expect(400)
    expect(tooLong.body).toMatchObject({
      code: 'VALIDATION',
      details: { field: 'name' },
    })
    await owner.browser
      .put(`/api/venues/${org}`)
      .send({ ...settings, defaultLanguage: 'fr' })
      .expect(400)
  })

  it('invites a new address, emails a sign-up link, resends and cancels', async () => {
    const { owner, manager, org } = await venue()
    await owner.browser
      .post(`/api/venues/${org}/team/invitations`)
      .send({
        email: ' New.Person@Example.com ',
        role: 'VENUE_MANAGER',
        language: 'pt',
      })
      .expect(200)
    const [email] = mailer.to('new.person@example.com')
    expect(email).toMatchObject({
      kind: 'venue-invitation',
      subject: 'Junte-se à equipe de "Grand Garden Hall" no Event Planner',
    })
    expect(email?.text).toContain(
      'http://localhost:5173/signup?email=new.person%40example.com',
    )
    const team = await manager.browser
      .get(`/api/venues/${org}/team`)
      .expect(200)
    expect(team.body.invitations).toMatchObject([
      {
        organizationId: org,
        email: 'new.person@example.com',
        role: 'VENUE_MANAGER',
      },
    ])

    const twice = await owner.browser
      .post(`/api/venues/${org}/team/invitations`)
      .send({ email: 'new.person@example.com', role: 'VENUE_OWNER' })
      .expect(409)
    expect(twice.body).toMatchObject({ code: 'ALREADY_INVITED' })
    // A Manager sees the team but changes nothing.
    await manager.browser
      .post(`/api/venues/${org}/team/invitations/resend`)
      .send({ email: 'new.person@example.com' })
      .expect(403)

    await owner.browser
      .post(`/api/venues/${org}/team/invitations/resend`)
      .send({ email: 'NEW.PERSON@example.com' })
      .expect(204)
    expect(mailer.to('new.person@example.com')).toHaveLength(2)
    await owner.browser
      .post(`/api/venues/${org}/team/invitations/cancel`)
      .send({ email: 'new.person@example.com' })
      .expect(204)
    expect(
      (await owner.browser.get(`/api/venues/${org}/team`).expect(200)).body
        .invitations,
    ).toEqual([])
    await owner.browser
      .post(`/api/venues/${org}/team/invitations/cancel`)
      .send({ email: 'new.person@example.com' })
      .expect(404)
    await owner.browser
      .post(`/api/venues/${org}/team/invitations/resend`)
      .send({ email: 'not an email' })
      .expect(404)
  })

  it('adds an existing account at once, with an email, and refuses a member twice', async () => {
    const { owner, stranger, org } = await venue()
    await owner.browser
      .post(`/api/venues/${org}/team/invitations`)
      .send({ email: stranger.email, role: 'VENUE_MANAGER' })
      .expect(200)
    const sent = mailer
      .to(stranger.email)
      .filter((message) => message.kind.startsWith('venue'))
    expect(sent).toMatchObject([
      {
        kind: 'venue-access-granted',
        subject: 'You joined the team of "Grand Garden Hall"',
      },
    ])
    expect(sent[0]?.text).toContain(
      `http://localhost:5173/venues/${org}/events`,
    )
    const listed = await stranger.browser.get('/api/venues').expect(200)
    expect(
      (listed.body as { organization: { name: string } }[]).map(
        (w) => w.organization.name,
      ),
    ).toEqual(['Grand Garden Hall', 'Seaside Terrace'])
    const again = await owner.browser
      .post(`/api/venues/${org}/team/invitations`)
      .send({ email: stranger.email, role: 'VENUE_OWNER' })
      .expect(409)
    expect(again.body).toMatchObject({ code: 'ALREADY_MEMBER' })
    await owner.browser
      .post(`/api/venues/${org}/team/invitations`)
      .send({ email: 'x@example.com', role: 'ADMIN' })
      .expect(400)
  })

  it('turns an invitation into membership once the new account’s email is verified', async () => {
    const { owner, org } = await venue()
    await owner.browser
      .post(`/api/venues/${org}/team/invitations`)
      .send({ email: 'riley@example.com', role: 'VENUE_OWNER' })
      .expect(200)
    const riley = t.browser()
    await riley
      .post('/api/auth/sign-up')
      .send({
        name: 'Riley Quinn',
        email: 'riley@example.com',
        password: 'violet harbor kite',
      })
      .expect(201)
    // Not before the email is proved (D89).
    expect((await riley.get('/api/venues').expect(200)).body).toEqual([])
    const token = mailer.tokenFor('riley@example.com', 'verify-email')
    await riley.post('/api/auth/verify-email').send({ token }).expect(204)
    expect(
      (
        (await riley.get('/api/venues').expect(200)).body as { role: string }[]
      ).map((w) => w.role),
    ).toEqual(['VENUE_OWNER'])
    expect(
      (await owner.browser.get(`/api/venues/${org}/team`).expect(200)).body
        .invitations,
    ).toEqual([])
  })

  it('lets a Super User see every venue, read-only (D128)', async () => {
    const { owner, manager, org, other } = await venue()
    const support = await person('Support Person')
    await t.prisma.user.update({
      where: { id: support.id },
      data: { isSuperUser: true },
    })
    const listed = (await support.browser.get('/api/venues').expect(200))
      .body as { organization: { id: string; name: string }; role: string }[]
    expect(listed.map((w) => [w.organization.name, w.role])).toEqual([
      ['Grand Garden Hall', 'SUPER_USER'],
      ['Seaside Terrace', 'SUPER_USER'],
    ])
    expect(
      (await support.browser.get(`/api/venues/${org}`).expect(200)).body.role,
    ).toBe('SUPER_USER')
    const team = await support.browser
      .get(`/api/venues/${org}/team`)
      .expect(200)
    expect(team.body.members).toHaveLength(2)
    await support.browser.get(`/api/venues/${other}/team`).expect(200)

    // Looking only: every change is refused.
    await support.browser.put(`/api/venues/${org}`).send(settings).expect(403)
    await support.browser
      .post(`/api/venues/${org}/team/invitations`)
      .send({ email: 'x@example.com', role: 'VENUE_MANAGER' })
      .expect(403)
    await support.browser
      .put(`/api/venues/${org}/team/members/${manager.id}`)
      .send({ role: 'VENUE_OWNER' })
      .expect(403)
    await support.browser
      .delete(`/api/venues/${org}/team/members/${owner.id}`)
      .expect(403)
    // An unknown venue is still not found.
    await support.browser
      .get('/api/venues/00000000-0000-4000-8000-000000000000')
      .expect(404)
  })

  it('changes roles and removes members as the Owner, never oneself', async () => {
    const { owner, manager, stranger, org } = await venue()
    const members = async () =>
      (await owner.browser.get(`/api/venues/${org}/team`).expect(200)).body
        .members as {
        name: string
        role: string
        isYou: boolean
        since: string
      }[]
    expect((await members()).map((m) => [m.name, m.role, m.isYou])).toEqual([
      ['Dana Levi', 'VENUE_OWNER', true],
      ['Noa Barak', 'VENUE_MANAGER', false],
    ])
    expect(Number.isNaN(Date.parse((await members())[0]!.since))).toBe(false)

    await manager.browser
      .put(`/api/venues/${org}/team/members/${owner.id}`)
      .send({ role: 'VENUE_MANAGER' })
      .expect(403)
    const self = await owner.browser
      .delete(`/api/venues/${org}/team/members/${owner.id}`)
      .expect(409)
    expect(self.body).toMatchObject({ code: 'SELF_PERMISSION' })
    await owner.browser
      .put(`/api/venues/${org}/team/members/${stranger.id}`)
      .send({ role: 'VENUE_OWNER' })
      .expect(404)
    await owner.browser
      .put(`/api/venues/${org}/team/members/${manager.id}`)
      .send({ role: 'VENUE_OWNER' })
      .expect(204)
    // Two Owners now: Noa may step Dana down, but not herself.
    await manager.browser
      .put(`/api/venues/${org}/team/members/${owner.id}`)
      .send({ role: 'VENUE_MANAGER' })
      .expect(204)
    // Dana is a Manager now, and changes nobody. (The last Owner can't be
    // reached: only an Owner changes roles, and never their own.)
    const stepped = await owner.browser
      .put(`/api/venues/${org}/team/members/${manager.id}`)
      .send({ role: 'VENUE_MANAGER' })
      .expect(403)
    expect(stepped.body).toMatchObject({ code: 'FORBIDDEN' })
    await manager.browser
      .delete(`/api/venues/${org}/team/members/${owner.id}`)
      .expect(204)
    await owner.browser.get(`/api/venues/${org}`).expect(404)
  })
})

describe('spaces and layout templates (Phase 36)', () => {
  let t: TestApp

  beforeAll(async () => {
    t = await createTestApp({ venuesEnabled: true })
  })
  afterAll(async () => {
    await t.close()
  })
  beforeEach(async () => {
    await resetDatabase(t.prisma)
  })

  const PHOTO = `data:image/png;base64,${Buffer.from('fake png').toString('base64')}`
  const SPACE = {
    name: 'Main Hall',
    address: '12 Orchard Lane',
    maxPeople: 250,
    maxTables: 25,
    timeZone: 'Asia/Jerusalem',
  }

  async function venue() {
    const owner = t.browser()
    const ownerAccount = await signUp(owner, 'Dana Levi')
    const manager = t.browser()
    const managerAccount = await signUp(manager, 'Noa Barak')
    const stranger = t.browser()
    await signUp(stranger, 'Sam Stone')
    const support = t.browser()
    const supportAccount = await signUp(support, 'Support Person')
    await t.prisma.user.update({
      where: { id: supportAccount.id },
      data: { isSuperUser: true },
    })
    const { organizationId } = await createVenue(t.prisma, {
      name: 'Grand Garden Hall',
      ownerEmail: ownerAccount.email,
    })
    await t.prisma.organizationMember.create({
      data: {
        organizationId,
        userId: managerAccount.id,
        role: 'VENUE_MANAGER',
      },
    })
    const base = `/api/venues/${organizationId}`
    return { owner, manager, stranger, support, base }
  }

  it('creates, lists, changes and archives spaces, with a unique name and a photo', async () => {
    const { owner, manager, base } = await venue()
    const created = await owner
      .post(`${base}/spaces`)
      .send({ ...SPACE, name: '  Main Hall ', photo: PHOTO })
      .expect(201)
    expect(created.body).toMatchObject({ name: 'Main Hall', archived: false })
    expect(created.body.photo).toMatch(/^\/api\/files\/[0-9a-f-]{36}\.png$/)
    await owner.get(created.body.photo).expect(200)

    const twice = await manager
      .post(`${base}/spaces`)
      .send({ ...SPACE, name: 'main hall' })
      .expect(400)
    expect(twice.body).toMatchObject({
      code: 'VALIDATION',
      details: { field: 'name', reason: 'duplicate' },
    })
    // A Manager manages spaces too (D112).
    await manager
      .post(`${base}/spaces`)
      .send({ ...SPACE, name: 'Garden' })
      .expect(201)

    const list = await manager.get(`${base}/spaces`).expect(200)
    expect(
      (list.body as { space: { name: string }; layoutCount: number }[]).map(
        (summary) => [summary.space.name, summary.layoutCount],
      ),
    ).toEqual([
      ['Garden', 0],
      ['Main Hall', 0],
    ])

    // The photo is kept when its own address comes back.
    const kept = await owner
      .put(`${base}/spaces/${created.body.id}`)
      .send({ ...SPACE, maxPeople: 300, photo: created.body.photo })
      .expect(200)
    expect(kept.body).toMatchObject({
      maxPeople: 300,
      photo: created.body.photo,
    })
    const removed = await owner
      .put(`${base}/spaces/${created.body.id}`)
      .send({ ...SPACE, photo: null })
      .expect(200)
    expect(removed.body.photo).toBeNull()
    await owner.get(created.body.photo).expect(404)

    const archived = await owner
      .put(`${base}/spaces/${created.body.id}/archived`)
      .send({ archived: true })
      .expect(200)
    expect(archived.body.archived).toBe(true)
  })

  it('builds a template: tables, the plan, a stale save refused, a copy with its own picture', async () => {
    const { owner, base } = await venue()
    const space = (await owner.post(`${base}/spaces`).send(SPACE).expect(201))
      .body as { id: string }
    const created = await owner
      .post(`${base}/spaces/${space.id}/templates`)
      .send({ name: ' Wedding Rounds ' })
      .expect(201)
    const id = created.body.id as string
    expect(created.body).toMatchObject({
      name: 'Wedding Rounds',
      version: 0,
      tables: [],
    })

    await owner
      .post(`${base}/templates/${id}/tables`)
      .send({ number: 1, capacity: 10, shape: 'CIRCLE' })
      .expect(201)
    const two = await owner
      .post(`${base}/templates/${id}/tables`)
      .send({ number: 2, capacity: 8, shape: 'SQUARE' })
      .expect(201)
    expect(
      two.body.tables.map((table: { number: number }) => table.number),
    ).toEqual([1, 2])
    const taken = await owner
      .post(`${base}/templates/${id}/tables`)
      .send({ number: 2, capacity: 8, shape: 'SQUARE' })
      .expect(409)
    expect(taken.body.code).toBe('DUPLICATE_TABLE_NUMBER')
    await owner
      .put(`${base}/templates/${id}/tables/2`)
      .send({ number: 2, capacity: 12, shape: 'RECTANGLE' })
      .expect(200)
    await owner
      .put(`${base}/templates/${id}/tables/9`)
      .send({ number: 9, capacity: 8, shape: 'CIRCLE' })
      .expect(404)
    await owner.delete(`${base}/templates/${id}/tables/x`).expect(404)

    const saved = await owner
      .put(`${base}/templates/${id}/layout`)
      .send({
        version: 0,
        roomWidth: 2400,
        roomDepth: 1800,
        floorImage: PHOTO,
        floorImageTransparency: 40,
        floorImageZoom: 100,
        floorImageRotation: 0,
        placements: [{ tableId: `${id}#1`, x: 400, y: 300, rotation: 45 }],
        objects: [
          {
            id: 'stage',
            kind: 'STAGE',
            x: 1000,
            y: 100,
            width: 600,
            height: 200,
            rotation: 0,
            label: 'Stage',
          },
        ],
      })
      .expect(200)
    expect(saved.body).toMatchObject({ version: 1, roomWidth: 2400 })
    expect(saved.body.tables[0]).toMatchObject({
      number: 1,
      x: 400,
      y: 300,
      rotation: 45,
    })
    expect(saved.body.tables[1]).toMatchObject({ number: 2, x: null, y: null })
    expect(saved.body.objects).toMatchObject([{ id: 'stage', label: 'Stage' }])
    const stale = await owner
      .put(`${base}/templates/${id}/layout`)
      .send({
        version: 0,
        roomWidth: 2000,
        roomDepth: 1500,
        floorImage: null,
        floorImageTransparency: 40,
        floorImageZoom: 100,
        floorImageRotation: 0,
        placements: [],
        objects: [],
      })
      .expect(409)
    expect(stale.body.code).toBe('LAYOUT_CHANGED')

    const copy = await owner
      .post(`${base}/templates/${id}/duplicate`)
      .expect(201)
    expect(copy.body).toMatchObject({ name: 'Wedding Rounds (2)', version: 0 })
    expect(copy.body.tables).toEqual(saved.body.tables)
    expect(copy.body.floorImage).not.toBe(saved.body.floorImage)
    await owner.get(copy.body.floorImage).expect(200)
    const third = await owner
      .post(`${base}/templates/${id}/duplicate`)
      .expect(201)
    expect(third.body.name).toBe('Wedding Rounds (3)')

    const renamed = await owner
      .put(`${base}/templates/${copy.body.id}/name`)
      .send({ name: 'Gala' })
      .expect(200)
    expect(renamed.body.name).toBe('Gala')
    await owner
      .put(`${base}/templates/${copy.body.id}/name`)
      .send({ name: 'wedding rounds' })
      .expect(400)
    await owner
      .put(`${base}/templates/${copy.body.id}/archived`)
      .send({ archived: true })
      .expect(200)

    const details = await owner.get(`${base}/spaces/${space.id}`).expect(200)
    expect(
      (
        details.body.templates as {
          template: { name: string; archived: boolean }
        }[]
      ).map((item) => [item.template.name, item.template.archived]),
    ).toEqual([
      ['Gala', true],
      ['Wedding Rounds', false],
      ['Wedding Rounds (3)', false],
    ])
    expect(details.body.templates[1].figures).toMatchObject({
      tables: 2,
      chairs: 22,
    })
    const template = await owner.get(`${base}/templates/${id}`).expect(200)
    expect(template.body).toMatchObject({
      template: { id },
      space: { id: space.id },
      upcomingEventCount: 0,
    })
    const list = await owner.get(`${base}/spaces`).expect(200)
    expect(list.body[0].layoutCount).toBe(2)
  })

  it('keeps every other venue, and a Super User, out of the changes', async () => {
    const { owner, stranger, support, base } = await venue()
    const space = (await owner.post(`${base}/spaces`).send(SPACE).expect(201))
      .body as { id: string }
    const template = (
      await owner
        .post(`${base}/spaces/${space.id}/templates`)
        .send({ name: 'Rounds' })
        .expect(201)
    ).body as { id: string }
    for (const path of [
      `${base}/spaces`,
      `${base}/spaces/${space.id}`,
      `${base}/templates/${template.id}`,
    ]) {
      await stranger.get(path).expect(404)
    }
    await stranger.post(`${base}/spaces`).send(SPACE).expect(404)
    // A Super User looks at every venue, and changes nothing (D128).
    await support.get(`${base}/spaces/${space.id}`).expect(200)
    await support
      .post(`${base}/spaces`)
      .send({ ...SPACE, name: 'Roof' })
      .expect(403)
    await support
      .post(`${base}/templates/${template.id}/tables`)
      .send({ number: 1, capacity: 8, shape: 'CIRCLE' })
      .expect(403)
    // Unknown and malformed ids are not found.
    await owner.get(`${base}/spaces/not-an-id`).expect(404)
    await owner
      .get(`${base}/templates/00000000-0000-4000-8000-000000000000`)
      .expect(404)
  })

  it('shows each space’s and layout’s upcoming events, and removes a table', async () => {
    const { owner, base } = await venue()
    const organizationId = base.split('/').at(-1)!
    const space = (await owner.post(`${base}/spaces`).send(SPACE).expect(201))
      .body as { id: string }
    const template = (
      await owner
        .post(`${base}/spaces/${space.id}/templates`)
        .send({ name: 'Rounds' })
        .expect(201)
    ).body as { id: string }
    await owner
      .post(`${base}/templates/${template.id}/tables`)
      .send({ number: 1, capacity: 10, shape: 'CIRCLE' })
      .expect(201)
    const removed = await owner
      .delete(`${base}/templates/${template.id}/tables/1`)
      .expect(200)
    expect(removed.body.tables).toEqual([])
    await owner.delete(`${base}/templates/${template.id}/tables/1`).expect(404)

    // Venue events come in Phase 37; here they are written directly.
    const venueEvent = async (
      name: string,
      startsAt: string,
      client: boolean,
    ) => {
      const event = await t.prisma.event.create({
        data: {
          name,
          startsAt: new Date(startsAt),
          timeZone: 'Asia/Jerusalem',
          maxAttendees: 200,
          defaultAllowedAttendees: 2,
          rsvpLanguage: 'en',
          location: '12 Orchard Lane',
          rsvpSlug: `${name.replace(/\W/g, '').toLowerCase()}-${Date.now()}`,
        },
      })
      await t.prisma.venueEvent.create({
        data: {
          eventId: event.id,
          organizationId,
          spaceId: space.id,
          templateId: template.id,
          client: client
            ? {
                create: {
                  name: 'Noa Cohen',
                  email: 'noa@example.com',
                  sentAt: new Date(),
                },
              }
            : undefined,
        },
      })
      return event
    }
    const wedding = await venueEvent(
      'Wedding',
      '2031-06-01T17:00:00.000Z',
      true,
    )
    await venueEvent('Gala', '2032-01-01T17:00:00.000Z', false)
    await venueEvent('Last Year', '2020-01-01T17:00:00.000Z', false)
    await t.prisma.guest.create({
      data: {
        eventId: wedding.id,
        firstName: 'Avi',
        lastName: 'Mor',
        phone: '050-000-0001',
        normalizedPhone: '+972500000001',
        allowedAttendees: 3,
        confirmedAttendees: 3,
        rsvpStatus: 'APPROVED',
      },
    })

    const list = await owner.get(`${base}/spaces`).expect(200)
    expect(list.body[0]).toMatchObject({
      upcomingEventCount: 2,
      nextEvent: { id: wedding.id, name: 'Wedding' },
    })
    const details = await owner.get(`${base}/spaces/${space.id}`).expect(200)
    expect(
      (details.body.upcomingEvents as { event: { name: string } }[]).map(
        (item) => item.event.name,
      ),
    ).toEqual(['Wedding', 'Gala'])
    expect(details.body.upcomingEvents[0]).toMatchObject({
      status: 'INVITATION_SENT',
      client: { name: 'Noa Cohen', email: 'noa@example.com' },
      confirmedAttendees: 3,
      isPast: false,
      templateName: 'Rounds',
      space: { id: space.id, name: 'Main Hall' },
    })
    expect(details.body.upcomingEvents[0].invitationExpiresAt).not.toBeNull()
    expect(details.body.upcomingEvents[1]).toMatchObject({
      status: 'AWAITING_CLIENT',
      client: null,
    })
    expect(details.body.templates[0].upcomingEventCount).toBe(2)
    const one = await owner.get(`${base}/templates/${template.id}`).expect(200)
    expect(one.body.upcomingEventCount).toBe(2)
  })
})
