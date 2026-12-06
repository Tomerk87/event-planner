import { PrismaPg } from '@prisma/adapter-pg'
import { runSuperUser } from '../auth/super-user-command.ts'
import { PrismaClient } from '../generated/prisma/client.ts'

/**
 * Super User is set only in the database (PRD section 3.2, D128). Usage:
 *   npm run super-user -- someone@example.com                         grant
 *   npm run super-user -- someone@example.com --off                   remove
 *   npm run super-user -- someone@example.com --create --name "Name"  create if needed
 *   npm run super-user -- someone@example.com --link                  a new password link
 * Reads DATABASE_URL, PUBLIC_APP_URL (or CORS_ORIGIN) and
 * PASSWORD_RESET_MINUTES from the environment or backend/.env.
 */
try {
  process.loadEnvFile()
} catch {
  // The environment provides the settings.
}
const appUrl = (
  process.env['PUBLIC_APP_URL']?.trim() ||
  process.env['CORS_ORIGIN']?.trim() ||
  'http://localhost:5173'
).replace(/\/+$/, '')
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }),
})
try {
  process.exitCode = await runSuperUser(process.argv.slice(2), {
    prisma,
    appUrl,
    linkMinutes: Number(process.env['PASSWORD_RESET_MINUTES'] ?? 60) || 60,
    log: (line) => console.log(line),
    error: (line) => console.error(line),
  })
} finally {
  await prisma.$disconnect()
}
