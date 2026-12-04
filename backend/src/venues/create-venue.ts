import { normalizeEmail } from '../domain/accounts.ts'
import { DomainError } from '../domain/errors.ts'
import {
  validateOrganizationInput,
  type VenueLanguage,
} from '../domain/venues.ts'
import type { PrismaClient } from '../generated/prisma/client.ts'

export interface CreateVenueInput {
  name: string
  /** The email of an existing account, which becomes the venue's Owner. */
  ownerEmail: string
  defaultLanguage?: VenueLanguage
  /** Adds two sample spaces and a layout, for trying venues locally. */
  sample?: boolean
}

/**
 * Creates a venue with its first Owner (V2.2: venues are set up by us, not
 * by sign-up; `npm run create-venue`). The Owner then invites the rest of the
 * team in the application. A sample venue gets two spaces and a layout of
 * ten round tables, so it can be tried at once.
 */
export async function createVenue(
  prisma: PrismaClient,
  input: CreateVenueInput,
): Promise<{ organizationId: string }> {
  const details = validateOrganizationInput({
    name: input.name,
    defaultLanguage: input.defaultLanguage ?? 'en',
    contactEmail: null,
    contactPhone: null,
  })
  const owner = await prisma.user.findUnique({
    where: { email: normalizeEmail(input.ownerEmail) },
  })
  if (!owner) {
    throw new DomainError('ACCOUNT_NOT_FOUND')
  }
  return prisma.$transaction(async (tx) => {
    const already = await tx.organizationMember.findFirst({
      where: { userId: owner.id, organization: { name: details.name } },
    })
    if (already) {
      throw new DomainError('ALREADY_MEMBER')
    }
    const organization = await tx.organization.create({
      data: {
        ...details,
        members: { create: { userId: owner.id, role: 'VENUE_OWNER' } },
      },
    })
    if (input.sample) {
      await tx.venueSpace.create({
        data: {
          organizationId: organization.id,
          name: 'Main Hall',
          address: '1 Sample Street',
          maxPeople: 250,
          maxTables: 25,
          timeZone: 'Asia/Jerusalem',
          templates: {
            create: {
              name: 'Wedding Rounds',
              tables: {
                create: Array.from({ length: 10 }, (_, index) => ({
                  number: index + 1,
                  capacity: 10,
                  shape: 'CIRCLE' as const,
                  x: 300 + (index % 5) * 350,
                  y: 400 + Math.floor(index / 5) * 450,
                })),
              },
              objects: {
                create: [
                  {
                    id: 'stage',
                    kind: 'STAGE',
                    x: 1000,
                    y: 120,
                    width: 600,
                    height: 200,
                    rotation: 0,
                    label: 'Stage',
                    position: 0,
                  },
                ],
              },
            },
          },
        },
      })
      await tx.venueSpace.create({
        data: {
          organizationId: organization.id,
          name: 'Garden',
          address: '1 Sample Street',
          maxPeople: 120,
          timeZone: 'Asia/Jerusalem',
        },
      })
    }
    return { organizationId: organization.id }
  })
}
