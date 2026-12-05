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
  /**
   * Events the Super User is not a member of, where they act as SUPER_USER
   * (D128); on the others they keep their own role.
   */
  notMemberOf: readonly string[] = [],
): DemoState {
  return {
    ...state,
    demoRole: null,
    users: state.users.map((user) =>
      user.id === state.currentUserId ? { ...user, isSuperUser: true } : user,
    ),
    memberships: state.memberships.filter(
      (membership) =>
        !(
          membership.userId === state.currentUserId &&
          notMemberOf.includes(membership.eventId)
        ),
    ),
  }
}

export function superUserPersistence(
  now: Date,
  state?: DemoState,
  notMemberOf: readonly string[] = [],
) {
  return createMemoryPersistence<StoredDemo>({
    version: DATASET_VERSION,
    state: superUserState(now, state, notMemberOf),
  })
}
