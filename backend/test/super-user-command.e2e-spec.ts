import {
  runSuperUser,
  SUPER_USER_USAGE,
} from '../src/auth/super-user-command.ts'
import {
  createTestApp,
  resetDatabase,
  signUp,
  type TestApp,
} from './test-app.ts'

/** `npm run super-user` (PRD 3.2, D128), on the test database. */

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

async function run(args: string[]) {
  const out: string[] = []
  const code = await runSuperUser(args, {
    prisma: t.prisma,
    appUrl: 'http://localhost:5173',
    linkMinutes: 60,
    log: (line) => out.push(line),
    error: (line) => out.push(`error: ${line}`),
  })
  return { code, out }
}

/** The token of the set-password link the command printed. */
function tokenOf(out: string[]): string {
  const url = out.find((line) => line.startsWith('http'))
  expect(url).toMatch(/^http:\/\/localhost:5173\/reset-password\?token=/)
  return new URL(url!).searchParams.get('token')!
}

describe('npm run super-user', () => {
  it('makes an existing account a Super User, and takes it away', async () => {
    const account = await signUp(t.browser(), 'Dana Levi')
    expect(await run([account.email.toUpperCase()])).toEqual({
      code: 0,
      out: [`${account.email} is now a Super User.`],
    })
    expect(
      (await t.prisma.user.findUniqueOrThrow({ where: { id: account.id } }))
        .isSuperUser,
    ).toBe(true)
    expect(await run([account.email, '--off'])).toEqual({
      code: 0,
      out: [`${account.email} is no longer a Super User.`],
    })
  })

  it('creates a missing account as a Super User, with a link to choose the password', async () => {
    const { code, out } = await run([
      ' Tomer@Example.com ',
      '--create',
      '--name',
      ' Tomer Kfir ',
    ])
    expect(code).toBe(0)
    expect(out[0]).toBe(
      'Created Tomer Kfir (tomer@example.com) as a Super User.',
    )
    expect(out[1]).toBe('Set the password within 60 minutes:')
    const user = await t.prisma.user.findUniqueOrThrow({
      where: { email: 'tomer@example.com' },
    })
    expect(user).toMatchObject({ name: 'Tomer Kfir', isSuperUser: true })
    expect(user.emailVerifiedAt).not.toBeNull()

    // No password works until one is chosen with the link.
    const browser = t.browser()
    await browser
      .post('/api/auth/sign-in')
      .send({ email: 'tomer@example.com', password: 'violet harbor kite' })
      .expect(401)
    await t
      .browser()
      .post('/api/auth/reset-password')
      .send({ token: tokenOf(out), password: 'violet harbor kite' })
      .expect(204)
    const me = await browser
      .post('/api/auth/sign-in')
      .send({ email: 'tomer@example.com', password: 'violet harbor kite' })
      .expect(200)
    expect(me.body).toMatchObject({ isSuperUser: true })
    // The link works once.
    await t
      .browser()
      .post('/api/auth/reset-password')
      .send({ token: tokenOf(out), password: 'another long phrase' })
      .expect(410)
  })

  it('with --create, only promotes an account that exists, and is safe to run again', async () => {
    const account = await signUp(t.browser(), 'Dana Levi')
    expect(
      await run([account.email, '--create', '--name', 'Someone Else']),
    ).toEqual({ code: 0, out: [`${account.email} is now a Super User.`] })
    expect(
      (await t.prisma.user.findUniqueOrThrow({ where: { id: account.id } }))
        .name,
    ).toBe('Dana Levi')
    expect(
      (await run([account.email, '--create', '--name', 'Dana Levi'])).code,
    ).toBe(0)
    expect(await t.prisma.user.count()).toBe(1)
  })

  it('gives a new password link with --link', async () => {
    const account = await signUp(t.browser(), 'Dana Levi')
    const { code, out } = await run([account.email, '--link'])
    expect(code).toBe(0)
    await t
      .browser()
      .post('/api/auth/reset-password')
      .send({ token: tokenOf(out), password: 'a brand new phrase' })
      .expect(204)
  })

  it('explains what is missing or wrong', async () => {
    const usage = { code: 1, out: [`error: ${SUPER_USER_USAGE}`] }
    expect(await run([])).toEqual(usage)
    expect(await run(['a@example.com', 'b@example.com'])).toEqual(usage)
    expect(await run(['a@example.com', '--off', '--create'])).toEqual(usage)
    expect(await run(['a@example.com', '--bad'])).toEqual(usage)
    expect(await run(['not-an-email'])).toEqual({
      code: 1,
      out: ['error: "not-an-email" is not an email address.'],
    })
    expect(await run(['nobody@example.com'])).toEqual({
      code: 1,
      out: [
        'error: No account with the email nobody@example.com. Add --create --name "<name>" to create it.',
      ],
    })
    expect(await run(['nobody@example.com', '--create'])).toEqual({
      code: 1,
      out: ['error: --create needs --name "<full name>".'],
    })
    expect(
      await run(['nobody@example.com', '--create', '--name', 'x'.repeat(121)]),
    ).toEqual({
      code: 1,
      out: ['error: The name must be at most 120 characters.'],
    })
    expect(await t.prisma.user.count()).toBe(0)
  })
})
