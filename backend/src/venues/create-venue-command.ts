import { parseArgs } from 'node:util'
import { isDomainError } from '../domain/errors.ts'
import type { PrismaClient } from '../generated/prisma/client.ts'
import { createVenue } from './create-venue.ts'

export const CREATE_VENUE_USAGE =
  'Usage: npm run create-venue -- --name "<venue>" --owner <email> [--language en|he|pt] [--sample]'

/**
 * `npm run create-venue` (scripts/create-venue.ts): reads the options,
 * creates the venue and says what happened. Returns the exit code.
 */
export async function runCreateVenue(
  args: readonly string[],
  options: {
    prisma: PrismaClient
    production: boolean
    log: (line: string) => void
    error: (line: string) => void
  },
): Promise<number> {
  const { prisma, production, log, error } = options
  let values
  try {
    ;({ values } = parseArgs({
      args: [...args],
      options: {
        name: { type: 'string' },
        owner: { type: 'string' },
        language: { type: 'string', default: 'en' },
        sample: { type: 'boolean', default: false },
      },
    }))
  } catch {
    error(CREATE_VENUE_USAGE)
    return 1
  }
  const { name, owner, language, sample } = values
  if (!name || !owner || !['en', 'he', 'pt'].includes(language)) {
    error(CREATE_VENUE_USAGE)
    return 1
  }
  if (sample && production) {
    error('--sample is for trying venues locally, not for production.')
    return 1
  }
  try {
    const { organizationId } = await createVenue(prisma, {
      name,
      ownerEmail: owner,
      defaultLanguage: language as 'en' | 'he' | 'pt',
      sample,
    })
    log(
      `Created the venue "${name.trim()}" (${organizationId}) with ${owner} as its Owner.`,
    )
    return 0
  } catch (caught) {
    if (isDomainError(caught, 'ACCOUNT_NOT_FOUND')) {
      error(`No account with the email ${owner}. Sign up first.`)
    } else if (isDomainError(caught, 'ALREADY_MEMBER')) {
      error(`${owner} already has a venue named "${name.trim()}".`)
    } else if (isDomainError(caught, 'VALIDATION')) {
      error('The venue name must be 1 to 80 characters.')
    } else {
      throw caught
    }
    return 1
  }
}
