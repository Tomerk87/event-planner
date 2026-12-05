import { DomainError } from '../src/domain/errors.ts'
import { createVenue } from '../src/venues/create-venue.ts'
import {
  CREATE_VENUE_USAGE,
  runCreateVenue,
} from '../src/venues/create-venue-command.ts'
import {
  createTestApp,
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
