import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DomainError } from '../domain/errors.ts'
import { changeLanguage } from '../i18n/i18n.ts'
import { createFakeAccountBackend } from '../test/fakeAccountBackend.ts'
import { setViewportWidth } from '../test/matchMedia.ts'
import { createTestBackend, renderApp, TEST_NOW } from '../test/renderApp.tsx'
import type { StoredDemoClock } from '../services/mock/demoClock.ts'
import { createMemoryPersistence } from '../services/mock/persistence.ts'
import { change } from '../test/controls.ts'

const HEADLINE = 'Plan every guest. Manage every detail.'

function renderSignedOut(
  path = '/',
  backend = createTestBackend({ session: 'none' }),
) {
  return renderApp(path, undefined, { backend })
}

async function landing() {
  return screen.findByRole('heading', { level: 1, name: HEADLINE })
}

function fill(label: RegExp | string, value: string) {
  change(screen.getByLabelText(label), { target: { value } })
}

function signUpAs(name: string, email: string, password = 'long-enough-pass') {
  fill(/Full name/, name)
  fill(/Email/, email)
  fill(/^Password/, password)
  fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }))
}

async function myEvents() {
  return screen.findByRole('heading', { level: 1, name: 'My Events' })
}

describe('landing page', () => {
  it('presents the product and the three ways in', async () => {
    renderSignedOut()
    await landing()

    const header = screen.getByRole('banner')
    expect(
      within(header).getByRole('link', { name: 'Sign In' }),
    ).toHaveAttribute('href', '/signin')
    expect(
      within(header).getByRole('link', { name: 'Sign Up' }),
    ).toHaveAttribute('href', '/signup')
    expect(
      within(header).getByRole('link', { name: 'Features' }),
    ).toHaveAttribute('href', '#features')
    expect(screen.getAllByRole('button', { name: 'Try Demo' })).toHaveLength(3)
    expect(
      screen.getByText(
        'No account required. Explore fully populated demo events.',
      ),
    ).toBeInTheDocument()
    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      'Guest Management',
      'RSVP Tracking',
      'WhatsApp Invitations',
      'Seating & Tables',
    ])
    // The title is set just after the page shows (useDocumentTitle's effect).
    await waitFor(() =>
      expect(document.title).toBe('Plan every guest · Event Planner'),
    )
  })

  it('opens the populated demo with one click and no account', async () => {
    const { router } = renderSignedOut()
    await landing()

    fireEvent.click(screen.getAllByRole('button', { name: 'Try Demo' })[1]!)

    await myEvents()
    expect(router.state.location.pathname).toBe('/events')
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Maya & Daniel’s Wedding',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Demo Mode')).toBeInTheDocument()
    expect(screen.getByText('Alex Morgan')).toBeInTheDocument()
  })

  it('says so when the demo cannot be opened', async () => {
    renderSignedOut(
      '/',
      createTestBackend({
        session: 'none',
        failOperations: new Set(['auth.enterDemo']),
      }),
    )
    await landing()

    fireEvent.click(screen.getAllByRole('button', { name: 'Try Demo' })[0]!)

    expect(
      await screen.findByText(
        'The service is not available right now. Please try again.',
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Try Demo' })[0]).toBeEnabled()
  })

  it('offers the ways in from a menu on a phone', async () => {
    setViewportWidth(390)
    renderSignedOut()
    await landing()

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    const menu = screen.getByRole('menu')

    expect(
      within(menu).getByRole('menuitem', { name: 'Sign In' }),
    ).toHaveAttribute('href', '/signin')
    expect(
      within(menu).getByRole('menuitem', { name: 'Sign Up' }),
    ).toHaveAttribute('href', '/signup')
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Try Demo' }))
    await myEvents()
  })

  it('is translated', async () => {
    await changeLanguage('he')
    renderSignedOut()

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'כל האורחים במקום אחד. כל הפרטים בשליטה.',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: 'נסו את הדמו' }).length,
    ).toBeGreaterThan(0)
  })
})

describe('access without a session', () => {
  it.each(['/events', '/events/evt-1/guests', '/events/evt-1/permissions'])(
    'sends a signed-out visitor from %s to the landing page',
    async (path) => {
      const { router } = renderSignedOut(path)

      await landing()
      expect(router.state.location.pathname).toBe('/')
    },
  )

  it('keeps the public RSVP page open to everyone', async () => {
    renderSignedOut('/rsvp/abc123')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'This RSVP page is not available',
      }),
    ).toBeInTheDocument()
  })

  it.each(['/', '/signin', '/signup'])(
    'sends a visitor who is already in from %s to My Events',
    async (path) => {
      const { router } = renderApp(path)

      await myEvents()
      expect(router.state.location.pathname).toBe('/events')
    },
  )
})

describe('sign up, log out and sign in', () => {
  it('creates an account that starts with no events, and can add the first', async () => {
    renderSignedOut('/signup')
    await screen.findByRole('heading', {
      level: 1,
      name: 'Create your account',
    })
    // The browser-only preview accounts are gone (D85).
    expect(screen.queryByText('Preview version')).not.toBeInTheDocument()

    signUpAs('Riley Stone', 'riley@example.com')

    await myEvents()
    expect(await screen.findByText('No events yet')).toBeInTheDocument()
    expect(screen.getByText('Riley Stone')).toBeInTheDocument()
    expect(screen.queryByText('Demo Mode')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Reset Demo' }),
    ).not.toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Create your first event' }),
    )
    const dialog = screen.getByRole('dialog', { name: 'Create event' })
    change(within(dialog).getByLabelText(/Event Name/), {
      target: { value: 'Housewarming' },
    })
    change(within(dialog).getByLabelText(/^Date/), {
      target: { value: '2031-02-02' },
    })
    change(within(dialog).getByLabelText(/^Time \*/), {
      target: { value: '18:00' },
    })
    change(within(dialog).getByLabelText(/^Location/), {
      target: { value: 'Video call' },
    })
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Create Event' }),
    )

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Housewarming' }),
    ).toBeInTheDocument()
  })

  it('returns to the same account and its events after logging out and signing in', async () => {
    const backend = createTestBackend({ session: 'none' })
    const session = await backend.auth.signUp({
      name: 'Riley Stone',
      email: 'riley@example.com',
      password: 'long-enough-pass',
    })
    await backend.servicesFor(session).events.create({
      name: 'Housewarming',
      startsAt: '2031-02-02T16:00:00.000Z',
      timeZone: 'Asia/Jerusalem',
      maxAttendees: 60,
      defaultAllowedAttendees: 2,
      rsvpLanguage: 'en',
      country: 'IL',
      location: 'Garden Hall, Tel Aviv',
    })
    const { router } = renderApp('/events', undefined, { backend })
    await screen.findByRole('heading', { level: 2, name: 'Housewarming' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Account menu for Riley Stone' }),
    )
    fireEvent.click(screen.getByRole('menuitem', { name: 'Log out' }))

    await landing()
    expect(router.state.location.pathname).toBe('/')
    expect(await backend.auth.getSession()).toBeNull()

    fireEvent.click(
      within(screen.getByRole('banner')).getByRole('link', { name: 'Sign In' }),
    )
    await screen.findByRole('heading', { level: 1, name: 'Sign in' })
    fill(/Email/, 'Riley@Example.com')
    fill(/^Password/, 'whatever')
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Housewarming' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Levi Family Birthday' }),
    ).not.toBeInTheDocument()
  })

  it('logs out from the homepage sidebar, keeping the demo data', async () => {
    const { backend, services } = renderApp('/events')
    await screen.findByRole('list', { name: 'Events' })
    await services.events.remove('evt-5')

    fireEvent.click(
      within(screen.getByRole('complementary')).getByRole('button', {
        name: 'Log out',
      }),
    )

    await landing()
    fireEvent.click(screen.getAllByRole('button', { name: 'Try Demo' })[0]!)
    await screen.findByRole('list', { name: 'Events' })
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Spring Garden Party' }),
    ).not.toBeInTheDocument()
    expect(await backend.auth.getSession()).toEqual({ workspace: 'demo' })
  })

  it('returns to the landing page when the server ends the session', async () => {
    const accounts = createFakeAccountBackend()
    const backend = createTestBackend({ session: 'none', accounts })
    await backend.auth.signUp({
      name: 'Riley Stone',
      email: 'riley@example.com',
      password: 'long-enough-pass',
    })
    const { router } = renderApp('/events', undefined, { backend })
    await screen.findByText('No events yet')

    act(() => accounts.endSession())

    await landing()
    expect(router.state.location.pathname).toBe('/')
  })

  it('leaves a demo visitor alone when a request answers that no account is signed in', async () => {
    const accounts = createFakeAccountBackend()
    const backend = createTestBackend({ accounts })
    const { router } = renderApp('/events', undefined, { backend })
    await screen.findByRole('list', { name: 'Events' })

    act(() => accounts.endSession())

    expect(screen.getByRole('list', { name: 'Events' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/events')
  })

  it('offers log out from the user menu inside an event', async () => {
    renderApp('/events/evt-1/guests')
    await screen.findByRole('heading', { level: 1, name: 'Guests' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Account menu for Alex Morgan' }),
    )
    fireEvent.click(screen.getByRole('menuitem', { name: 'Log out' }))

    await landing()
  })

  it('fills in the invited address when opened from an invitation email', async () => {
    renderSignedOut('/signup?email=ada%40example.com')
    expect(await screen.findByLabelText(/Email/)).toHaveValue('ada@example.com')
    expect(screen.getByLabelText(/Full name/)).toHaveValue('')
  })

  it('explains each invalid sign-up field and a taken email', async () => {
    const backend = createTestBackend({ session: 'none' })
    await backend.auth.signUp({
      name: 'Dana',
      email: 'dana@example.com',
      password: 'long-enough-pass',
    })
    await backend.auth.signOut()
    renderSignedOut('/signup', backend)
    await screen.findByRole('heading', {
      level: 1,
      name: 'Create your account',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }))
    expect(screen.getByText('Enter your name.')).toBeInTheDocument()

    signUpAs('Riley', 'riley', 'long-enough-pass')
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()

    signUpAs('Riley', 'riley@example.com', 'short')
    expect(screen.getByText('Use at least 12 characters.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Password/)).toHaveAttribute(
      'aria-invalid',
      'true',
    )

    // Common, easily guessed or personal passwords are refused (D126).
    signUpAs('Riley', 'riley@example.com', 'qwerty123456')
    expect(
      screen.getByText(
        'This password is too common or easy to guess. Try a few unrelated words.',
      ),
    ).toBeInTheDocument()
    signUpAs('Riley Stone', 'riley.stone@example.com', 'riley.stone2026')
    expect(
      screen.getByText('Don’t use your name or email in your password.'),
    ).toBeInTheDocument()

    signUpAs('Dana Again', 'DANA@example.com')
    expect(
      await screen.findByText(
        'An account with this email already exists. Sign in instead.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeEnabled()
  })

  it('shows the password on request, and hides it again (D126)', async () => {
    renderSignedOut('/signup')
    await screen.findByRole('heading', {
      level: 1,
      name: 'Create your account',
    })
    const field = screen.getByLabelText(/^Password/)
    const show = screen.getByRole('button', { name: 'Show password' })
    expect(field).toHaveAttribute('type', 'password')
    expect(show).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(show)
    expect(field).toHaveAttribute('type', 'text')
    expect(show).toHaveAttribute('aria-pressed', 'true')
    expect(show).toHaveAttribute('title', 'Hide password')
    fireEvent.click(show)
    expect(field).toHaveAttribute('type', 'password')
    expect(
      screen.getByText(
        'At least 12 characters. A few unrelated words make a strong password that is easy to remember.',
      ),
    ).toBeInTheDocument()
  })

  it('refuses to sign in an unknown email without saying whether it exists, and explains missing details', async () => {
    renderSignedOut('/signin')
    await screen.findByRole('heading', { level: 1, name: 'Sign in' })

    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()

    fill(/Email/, 'nobody@example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()

    fill(/^Password/, 'whatever')
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email or password is incorrect.',
    )
    expect(screen.getByRole('link', { name: 'Sign Up' })).toHaveAttribute(
      'href',
      '/signup',
    )
  })

  it('shows a failed sign-up as a message, not as a field error', async () => {
    const accounts = createFakeAccountBackend()
    accounts.auth.signUp = () => Promise.reject(new DomainError('UNAVAILABLE'))
    renderSignedOut('/signup', createTestBackend({ session: 'none', accounts }))
    await screen.findByRole('heading', {
      level: 1,
      name: 'Create your account',
    })

    signUpAs('Riley Stone', 'riley@example.com')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The service is not available right now. Please try again.',
    )
  })

  it('offers no demo anywhere when this deployment has it switched off', async () => {
    const backend = createTestBackend({ session: 'none', demoAvailable: false })
    const first = renderSignedOut('/', backend)
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('button', { name: 'Try Demo' })).toBeNull()
    expect(
      screen.getAllByRole('link', { name: 'Sign Up' }).length,
    ).toBeGreaterThan(0)
    first.unmount()

    renderSignedOut('/signin', backend)
    await screen.findByRole('heading', { level: 1, name: 'Sign in' })
    expect(
      screen.queryByRole('button', {
        name: 'Or explore the demo without an account',
      }),
    ).toBeNull()
  })

  it('has only the demo on a demo-only site, and no account pages (D102)', async () => {
    const backend = createTestBackend({ session: 'none', accounts: null })
    const first = renderSignedOut('/', backend)
    await landing()
    expect(screen.queryByRole('link', { name: 'Sign In' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Sign Up' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Open menu' })).toBeNull()
    expect(
      screen.getByText(
        'A preview of Event Planner. Everything you see is sample data, kept only in your browser.',
      ),
    ).toBeInTheDocument()
    first.unmount()

    for (const path of [
      '/signin',
      '/signup',
      '/forgot-password',
      '/verify-email?token=abc',
      '/reset-password?token=abc',
    ]) {
      const { router, unmount } = renderSignedOut(path, backend)
      await landing()
      expect(router.state.location.pathname).toBe('/')
      unmount()
    }

    const { router } = renderSignedOut('/', backend)
    await landing()
    fireEvent.click(screen.getAllByRole('button', { name: 'Try Demo' })[0]!)
    await myEvents()
    expect(screen.getByText('Demo Mode')).toBeInTheDocument()
    // Back to the landing page, which sends a demo visitor to My Events.
    await act(() => router.navigate('/system'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/events'))
  })

  it('lets a visitor open the demo from either form', async () => {
    renderSignedOut('/signin')
    await screen.findByRole('heading', { level: 1, name: 'Sign in' })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Or explore the demo without an account',
      }),
    )

    await myEvents()
    await waitFor(() =>
      expect(screen.getByText('Demo Mode')).toBeInTheDocument(),
    )
  })

  it('says so when logging out fails, and stays signed in', async () => {
    renderApp('/events', undefined, {
      backend: createTestBackend({ failOperations: new Set(['auth.signOut']) }),
    })
    await screen.findByRole('list', { name: 'Events' })

    fireEvent.click(
      within(screen.getByRole('complementary')).getByRole('button', {
        name: 'Log out',
      }),
    )

    expect(
      await screen.findByText(
        'The service is not available right now. Please try again.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'My Events' }),
    ).toBeInTheDocument()
  })
})

describe('demo time limits (D99)', () => {
  const HOUR = 60 * 60 * 1000

  function timedDemo(clock?: StoredDemoClock) {
    let now = TEST_NOW
    const backend = createTestBackend({
      now: () => now,
      clockPersistence: createMemoryPersistence<StoredDemoClock>(
        ...(clock ? [clock] : []),
      ),
    })
    const later = (ms: number) => {
      now = new Date(now.getTime() + ms)
    }
    // The page checks when it is shown again, and every minute.
    const showPage = () =>
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'))
      })
    return { backend, later, showPage }
  }

  it('returns to the landing page after 12 hours without activity, saying why', async () => {
    const { backend, later, showPage } = timedDemo()
    const { router } = renderApp('/events', undefined, { backend })
    await myEvents()

    later(11 * HOUR)
    fireEvent.pointerDown(document.body)
    later(11 * HOUR)
    showPage()
    expect(
      screen.getByRole('heading', { name: 'My Events' }),
    ).toBeInTheDocument()

    later(1 * HOUR)
    showPage()
    await landing()
    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByText('Your demo has ended')).toBeInTheDocument()
    expect(
      screen.getByText(
        'The demo was not used for 12 hours, so its sample data was cleared. Try Demo starts a fresh one.',
      ),
    ).toBeInTheDocument()

    // A fresh demo, and the notice goes.
    const notice = screen.getByText('Your demo has ended').closest('[role]')!
    fireEvent.click(
      within(notice as HTMLElement).getByRole('button', { name: /Try Demo/ }),
    )
    await myEvents()
    expect(screen.queryByText('Your demo has ended')).not.toBeInTheDocument()
  })

  it('says at start-up that a demo older than 3 days ended', async () => {
    const started = new Date(TEST_NOW.getTime() - 72 * HOUR).toISOString()
    const { backend } = timedDemo({
      startedAt: started,
      lastActiveAt: TEST_NOW.toISOString(),
    })
    renderApp('/events', undefined, { backend })

    await landing()
    expect(
      screen.getByText(
        'A demo lasts 3 days, so its sample data was cleared. Try Demo starts a fresh one.',
      ),
    ).toBeInTheDocument()
  })

  it('shows when the demo ends on the demo badge', async () => {
    const { backend } = timedDemo()
    renderApp('/events', undefined, { backend })
    await myEvents()

    expect(
      await screen.findByTitle(
        /^The demo ends on .+ at .+, or after 12 hours without activity\.$/,
      ),
    ).toBeInTheDocument()
  })
})
