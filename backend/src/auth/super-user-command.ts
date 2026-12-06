import argon2 from 'argon2'
import { parseArgs } from 'node:util'
import { assertEmail } from '../domain/accounts.ts'
import { assertNonEmpty } from '../domain/errors.ts'
import type { PrismaClient } from '../generated/prisma/client.ts'
import { hashSessionToken, newSessionToken } from './session-token.ts'

export const SUPER_USER_USAGE = [
  'Usage:',
  '  npm run super-user -- <email>                           make an account a Super User',
  '  npm run super-user -- <email> --off                     take it away',
  '  npm run super-user -- <email> --create --name "<name>"  create the account if needed',
  '  npm run super-user -- <email> --link                    a new link to set the password',
].join('\n')

const NAME_MAX_LENGTH = 120

/**
 * `npm run super-user` (scripts/set-super-user.ts). Super User is set only
 * here, never from a screen (PRD 3.2, D128). With --create, a missing account
 * is created as a Super User with no usable password, and a one-time link to
 * choose one is printed, so no password is ever written down or committed.
 * Returns the exit code.
 */
export async function runSuperUser(
  args: readonly string[],
  options: {
    prisma: PrismaClient
    /** The application's address, for the link (PUBLIC_APP_URL). */
    appUrl: string
    /** How long the link works (PASSWORD_RESET_MINUTES). */
    linkMinutes: number
    log: (line: string) => void
    error: (line: string) => void
  },
): Promise<number> {
  const { prisma, log, error } = options
  let parsed
  try {
    parsed = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: {
        off: { type: 'boolean', default: false },
        create: { type: 'boolean', default: false },
        name: { type: 'string' },
        link: { type: 'boolean', default: false },
      },
    })
  } catch {
    error(SUPER_USER_USAGE)
    return 1
  }
  const { positionals, values } = parsed
  const [emailInput, ...extra] = positionals
  if (
    !emailInput ||
    extra.length > 0 ||
    (values.off && (values.create || values.link))
  ) {
    error(SUPER_USER_USAGE)
    return 1
  }
  let email: string
  try {
    email = assertEmail(emailInput)
  } catch {
    error(`"${emailInput}" is not an email address.`)
    return 1
  }

  const link = async (userId: string): Promise<string> => {
    const token = newSessionToken()
    await prisma.emailToken.create({
      data: {
        userId,
        kind: 'RESET_PASSWORD',
        tokenHash: hashSessionToken(token),
        expiresAt: new Date(Date.now() + options.linkMinutes * 60_000),
      },
    })
    const url = new URL('/reset-password', `${options.appUrl}/`)
    url.searchParams.set('token', token)
    return url.toString()
  }
  const printLink = (url: string) => {
    log(`Set the password within ${options.linkMinutes} minutes:`)
    log(url)
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (!existing) {
    if (!values.create) {
      error(
        `No account with the email ${email}. Add --create --name "<name>" to create it.`,
      )
      return 1
    }
    let name: string
    try {
      name = assertNonEmpty(values.name ?? '', 'name')
    } catch {
      error('--create needs --name "<full name>".')
      return 1
    }
    if (name.length > NAME_MAX_LENGTH) {
      error(`The name must be at most ${NAME_MAX_LENGTH} characters.`)
      return 1
    }
    // No usable password: a random one nobody knows, until the link is used.
    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await argon2.hash(newSessionToken()),
        isSuperUser: true,
        emailVerifiedAt: new Date(),
      },
    })
    log(`Created ${created.name} (${created.email}) as a Super User.`)
    printLink(await link(created.id))
    return 0
  }

  const updated = await prisma.user.update({
    where: { id: existing.id },
    data: { isSuperUser: !values.off },
  })
  log(
    `${updated.email} is ${updated.isSuperUser ? 'now' : 'no longer'} a Super User.`,
  )
  if (values.link) {
    printLink(await link(updated.id))
  }
  return 0
}
