/**
 * Changes the TEST database for the browser tests (frontend/e2e), for what
 * the API rightly refuses, such as an event that has already started.
 *
 *   node test/e2e-tools.ts make-past <eventId>
 *   node test/e2e-tools.ts super-user <email>
 *   node test/e2e-tools.ts create-venue <email> <name>   (prints its id)
 *
 * Refuses any database but the test one.
 */
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.ts'
import { createVenue } from '../src/venues/create-venue.ts'
import { assertTestDatabase } from './global-setup.ts'

try {
  process.loadEnvFile()
} catch {
  // CI provides the variables.
}
const [command, target, extra] = process.argv.slice(2)
const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: assertTestDatabase(process.env['TEST_DATABASE_URL']),
  }),
})
try {
  if (command === 'make-past' && target) {
    await prisma.event.update({
      where: { id: target },
      data: { startsAt: new Date(Date.now() - 60_000) },
    })
  } else if (command === 'super-user' && target) {
    await prisma.user.update({
      where: { email: target },
      data: { isSuperUser: true },
    })
  } else if (command === 'create-venue' && target && extra) {
    const { organizationId } = await createVenue(prisma, {
      name: extra,
      ownerEmail: target,
      sample: true,
    })
    process.stdout.write(organizationId)
  } else {
    throw new Error(
      'Usage: e2e-tools.ts make-past <eventId> | super-user <email> | create-venue <email> <name>',
    )
  }
} finally {
  await prisma.$disconnect()
}
