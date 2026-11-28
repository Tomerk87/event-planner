import { createContext, useContext } from 'react'
import type { SignInInput, SignUpInput } from '../../domain/accounts.ts'
import type {
  AccountEmailService,
  DemoEndReason,
  Session,
} from '../../services/contracts/index.ts'

export interface SessionContextValue {
  /** Null while nobody is signed in and the demo is not open. */
  session: Session | null
  /** False when this deployment has the public demo switched off. */
  demoAvailable: boolean
  /** False on a demo-only site, which has no Sign In or Sign Up (D102). */
  accountsAvailable: boolean
  /** True when the demo has the venues of V2.2 (`VITE_VENUES_ENABLED`). */
  venuesAvailable: boolean
  /** Where a visitor who just came in goes; My Events unless they chose. */
  landingPath: string
  /** Why the visitor's demo ended on its own (D99), until they go on. */
  demoEnded: DemoEndReason | null
  /** Email links of real accounts, which work without a session (D88). */
  accountEmail: AccountEmailService
  signUp: (input: SignUpInput) => Promise<void>
  signIn: (input: SignInInput) => Promise<void>
  /** Opens the demo; `landing` is where it starts (the venue demo, #22). */
  enterDemo: (landing?: string) => Promise<void>
  signOut: () => Promise<void>
}

export const SessionContext = createContext<SessionContextValue | null>(null)

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext)
  if (!value) {
    throw new Error('useSession must be used inside a SessionProvider')
  }
  return value
}
