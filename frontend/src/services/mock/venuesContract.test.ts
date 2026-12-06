import { describeVenuesContract } from '../contracts/venuesContract.ts'
import { generateDemoState } from './generator.ts'
import { createMockServices } from './mockServices.ts'
import { createMemoryPersistence } from './persistence.ts'
import { DATASET_VERSION, type StoredDemo } from './state.ts'

const NOW = new Date('2026-10-12T09:00:00.000Z')

const PEOPLE = { owner: 'usr-1', manager: 'usr-v1', outsider: 'usr-c1' }

/** The venue contract on the demo: every area, each person on shared data. */
describeVenuesContract(
  'mock provider',
  async () => {
    const state = generateDemoState(NOW)
    const persistence = createMemoryPersistence<StoredDemo>({
      version: DATASET_VERSION,
      state,
    })
    return {
      as: async (person) =>
        createMockServices({
          persistence,
          now: () => NOW,
          venues: true,
          actingUserId: PEOPLE[person],
        }).venues!,
      id: (demoId) => demoId,
      emailOf: (person) =>
        state.users.find((user) => user.id === PEOPLE[person])!.email,
    }
  },
  ['workspace', 'spaces'],
)
