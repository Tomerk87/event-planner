import { generateDemoState } from '../services/mock/generator.ts'
import { createMemoryPersistence } from '../services/mock/persistence.ts'
import {
  DATASET_VERSION,
  type DemoState,
  type StoredDemo,
} from '../services/mock/state.ts'

/**
 * A workspace whose user is a Super User, as a real account is made one on
 * the server. The demo no longer simulates Super User (it is internal), so
 * tests of what a Super User sees start from this.
 */
export function superUserState(
  now: Date,
  state: DemoState = generateDemoState(now),
): DemoState {
  return {
    ...state,
    demoRole: null,
    users: state.users.map((user) =>
      user.id === state.currentUserId ? { ...user, isSuperUser: true } : user,
    ),
  }
}

export function superUserPersistence(now: Date, state?: DemoState) {
  return createMemoryPersistence<StoredDemo>({
    version: DATASET_VERSION,
    state: superUserState(now, state),
  })
}
