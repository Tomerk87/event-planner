import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type {
  Backend,
  DemoEndReason,
  Session,
} from '../../services/contracts/index.ts'
import {
  PublicRsvpContext,
  ServicesContext,
} from '../../services/servicesContext.ts'
import styles from '../../shared/StandalonePage.module.css'
import { LoadingState } from '../../shared/ui/States.tsx'
import { SessionContext, type SessionContextValue } from './sessionContext.ts'

type SessionState =
  | { status: 'loading' }
  | {
      status: 'ready'
      session: Session | null
      /** Why the demo ended on its own (D99), shown on the landing page. */
      demoEnded?: DemoEndReason | null
    }

/**
 * Puts the session's limits in force before its pages show (D110). If the
 * server cannot say, its pages report that themselves; the limits stay.
 */
async function applyLimits(backend: Backend, session: Session | null) {
  try {
    await backend.applyLimits(session)
  } catch {
    return
  }
}

/** How often an open demo checks whether its time is up (D99). */
const DEMO_CHECK_MS = 60_000

interface SessionProviderProps {
  backend: Backend
  children: ReactNode
}

/**
 * Knows who is using the application and gives the pages beneath it the data
 * operations of that session. Cached data never outlives the session it was
 * loaded for.
 */
export function SessionProvider({ backend, children }: SessionProviderProps) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<SessionState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    void backend.auth
      .getSession()
      .catch(() => null)
      .then(async (session) => {
        await applyLimits(backend, session)
        if (!cancelled) {
          setState({
            status: 'ready',
            session,
            demoEnded: backend.demoTime?.consumeEndedAtStart() ?? null,
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [backend])

  // Another tab changed the data, for example a guest answered the RSVP.
  useEffect(
    () => backend.onExternalChange(() => void queryClient.invalidateQueries()),
    [backend, queryClient],
  )

  // The server no longer accepts the account's session (expired or
  // revoked): back to signed out, which the route guards turn into the
  // landing page. Nothing happens for a visitor with no account session.
  const current = useRef<Session | null>(null)
  useEffect(() => {
    current.current = state.status === 'ready' ? state.session : null
  }, [state])
  useEffect(
    () =>
      backend.onSessionEnded(() => {
        if (current.current?.workspace !== 'account') {
          return
        }
        queryClient.clear()
        setState({ status: 'ready', session: null })
      }),
    [backend, queryClient],
  )

  const session = state.status === 'ready' ? state.session : null
  const demoEnded = (state.status === 'ready' && state.demoEnded) || null

  // An open demo ends on its own after three days, or twelve hours without
  // activity (D99): checked every minute and when the tab is shown again.
  // Clicks and keys count as activity; background refreshes do not.
  const inDemo = session?.workspace === 'demo'
  useEffect(() => {
    const time = backend.demoTime
    if (!inDemo || !time) {
      return
    }
    function check() {
      const reason = time?.check()
      if (reason) {
        queryClient.clear()
        setState({ status: 'ready', session: null, demoEnded: reason })
      }
    }
    const noteActivity = () => time.noteActivity()
    function onVisible() {
      if (document.visibilityState === 'visible') {
        check()
      }
    }
    const timer = window.setInterval(check, DEMO_CHECK_MS)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pointerdown', noteActivity, true)
    window.addEventListener('keydown', noteActivity, true)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pointerdown', noteActivity, true)
      window.removeEventListener('keydown', noteActivity, true)
    }
  }, [backend, inDemo, queryClient])

  const [landingPath, setLandingPath] = useState('/events')

  const value = useMemo<SessionContextValue>(() => {
    async function change(next: Session | null) {
      await applyLimits(backend, next)
      queryClient.clear()
      setState({ status: 'ready', session: next })
    }
    return {
      session,
      demoAvailable: backend.demoAvailable,
      accountsAvailable: backend.accountsAvailable,
      venuesAvailable: backend.venuesAvailable,
      landingPath,
      demoEnded,
      accountEmail: backend.accountEmail,
      signUp: async (input) => change(await backend.auth.signUp(input)),
      signIn: async (input) => change(await backend.auth.signIn(input)),
      enterDemo: async (landing) => {
        const next = await backend.auth.enterDemo()
        // A demo left in the client's view (#23) starts again as the demo
        // user, who owns the venue: the client has no venue to land on.
        const demo = backend.servicesFor(next).demo
        if ((await demo?.getViewAs())?.view === 'CLIENT') {
          await demo?.setViewAs('SELF')
        }
        setLandingPath(landing ?? '/events')
        await change(next)
      },
      signOut: async () => {
        await backend.auth.signOut()
        change(null)
      },
    }
  }, [backend, queryClient, session, demoEnded, landingPath])

  const services = useMemo(
    () => (session ? backend.servicesFor(session) : null),
    [backend, session],
  )

  if (state.status === 'loading') {
    return (
      <main className={styles.page}>
        <LoadingState />
      </main>
    )
  }

  return (
    <SessionContext.Provider value={value}>
      <ServicesContext.Provider value={services}>
        <PublicRsvpContext.Provider value={backend.publicRsvp}>
          {children}
        </PublicRsvpContext.Provider>
      </ServicesContext.Provider>
    </SessionContext.Provider>
  )
}
