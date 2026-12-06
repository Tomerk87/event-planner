import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { createApiBackend } from '../src/services/api/apiBackend.ts'
import {
  describeVenuesContract,
  type VenueArea,
} from '../src/services/contracts/venuesContract.ts'
import { generateDemoState } from '../src/services/mock/generator.ts'
import { createMemoryPersistence } from '../src/services/mock/persistence.ts'
import { createPreferencesService } from '../src/services/preferences.ts'
import { API_PORT, BACKEND_DIR, testDatabaseUrl } from './server.ts'

/**
 * The areas of the venue contract the server has (PLAN.md phases 35–41).
 * Each backend phase adds its own once its server side is built.
 */
const AREAS: readonly VenueArea[] = ['workspace', 'spaces']

const PEOPLE = { owner: 'usr-1', manager: 'usr-v1', outsider: 'usr-c1' }

/** Keeps the session cookie between requests, as a browser does. */
function browserFetch(): typeof fetch {
  let cookie = ''
  return async (input, init) => {
    const headers = new Headers(init?.headers)
    if (cookie) {
      headers.set('Cookie', cookie)
    }
    const response = await fetch(input, { ...init, headers })
    const set = response.headers.getSetCookie()[0]
    if (set) {
      cookie = set.split(';')[0]!
    }
    return response
  }
}

/** The venue contract on the real API, on the demo's sample venue. */
describeVenuesContract(
  'API provider',
  async () => {
    const state = generateDemoState(new Date())
    const ids = JSON.parse(
      execFileSync('node', [path.join('test', 'contract-seed.ts')], {
        cwd: BACKEND_DIR,
        input: JSON.stringify(state),
        env: { ...process.env, TEST_DATABASE_URL: testDatabaseUrl() },
      }).toString('utf8'),
    ) as Record<string, string>
    return {
      as: async (person) => {
        const user = state.users.find((each) => each.id === PEOPLE[person])!
        const backend = createApiBackend({
          baseUrl: `http://localhost:${API_PORT}/api`,
          fetch: browserFetch(),
          preferences: createPreferencesService(createMemoryPersistence()),
          venues: true,
        })
        const session = await backend.auth.signIn({
          email: user.email,
          password: 'contract-password',
        })
        return backend.servicesFor(session).venues!
      },
      id: (demoId) => ids[demoId]!,
      emailOf: (person) =>
        state.users.find((user) => user.id === PEOPLE[person])!.email,
    }
  },
  AREAS,
)
