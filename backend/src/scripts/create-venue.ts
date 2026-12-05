import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.ts'
import { runCreateVenue } from '../venues/create-venue-command.ts'

/**
 * Creates a venue and its first Owner (V2.2). Usage:
 *   npm run create-venue -- --name "Grand Garden Hall" --owner someone@example.com
 * Options: --language he|pt|en (default en), and --sample to add two sample
 * spaces and a layout for trying venues locally (not in production).
 * The Owner needs an account: sign up first.
 */
try {
  process.loadEnvFile()
} catch {
  // The environment provides DATABASE_URL.
}
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
})
try {
  process.exitCode = await runCreateVenue(process.argv.slice(2), {
    prisma,
    production: process.env['NODE_ENV'] === 'production',
    log: (line) => console.log(line),
    error: (line) => console.error(line),
  })
} finally {
  await prisma.$disconnect()
}
