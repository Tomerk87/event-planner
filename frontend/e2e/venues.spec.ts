import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openNavigation, startInDemo } from './helpers.ts'

/**
 * The venue workspace (V2.2, PLAN.md Phase 25), on the demo with
 * VITE_VENUES_ENABLED (the venues-* projects). The other projects run with
 * venues off and prove nothing changes then.
 */

const VENUE_EVENTS = '/venues/org-1/events'

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze()
  expect(
    results.violations.map((violation) => ({
      rule: violation.id,
      elements: violation.nodes.map((node) => node.target.join(' ')),
    })),
  ).toEqual([])
}

async function expectNoSidewaysScroll(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    )
    .toBe(0)
}

test.beforeEach(async ({ page }) => {
  await startInDemo(page)
})

test('the switcher moves between the personal workspace and a venue', async ({
  page,
}) => {
  await page.goto('/events')
  const nav = await openNavigation(page)
  await nav.getByRole('button', { name: /^Workspace: Personal/ }).click()
  await nav.getByRole('link', { name: /Grand Garden Hall/ }).click()

  await expect(page).toHaveURL(VENUE_EVENTS)
  await expect(
    page.getByRole('heading', { level: 2, name: 'Dana & Yossi’s Wedding' }),
  ).toBeVisible()
  const venueNav = await openNavigation(page)
  await expect(
    venueNav.getByRole('button', { name: /^Workspace: Grand Garden Hall/ }),
  ).toBeVisible()

  await venueNav
    .getByRole('button', { name: /^Workspace: Grand Garden Hall/ })
    .click()
  await venueNav.getByRole('link', { name: /Personal/ }).click()
  await expect(page).toHaveURL('/events')
  await expect(
    page.getByRole('heading', { level: 2, name: 'Maya & Daniel’s Wedding' }),
  ).toBeVisible()
})

test('a venue’s My Events keeps its filters in the address', async ({
  page,
}) => {
  await page.goto(`${VENUE_EVENTS}?show=past`)
  const list = page.getByRole('list', { name: 'Events' })
  await expect(list.getByRole('article')).toHaveCount(2)

  await page.reload()
  await expect(list.getByRole('article')).toHaveCount(2)
  await expect(page.getByRole('tab', { name: /^Past/ })).toHaveAttribute(
    'aria-selected',
    'true',
  )
})

test('a venue the visitor does not belong to is not found', async ({
  page,
}) => {
  await page.goto('/venues/org-404/events')
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible()
})

const VENUE_PAGES = [
  ['My Events', VENUE_EVENTS],
  ['My Spaces', '/venues/org-1/spaces'],
  ['a space', '/venues/org-1/spaces/spc-1-1'],
  ['Team', '/venues/org-1/team'],
  ['Settings', '/venues/org-1/settings'],
  ['a layout template', '/venues/org-1/spaces/spc-1-1/layouts/tpl-1-1-3'],
  ['the create event wizard', '/venues/org-1/events/new'],
  ['a venue event’s Dashboard', '/events/evt-7/dashboard'],
  ['a venue event’s Guests', '/events/evt-7/guests'],
  ['a venue event’s Layout', '/events/evt-7/layout'],
  ['a venue event’s Settings', '/events/evt-7/settings'],
  ['a venue event’s Permissions', '/events/evt-7/permissions'],
  [
    'the create event details',
    '/venues/org-1/events/new?space=spc-1-1&layout=tpl-1-1-1',
  ],
] as const

for (const language of ['en', 'he', 'pt'] as const) {
  test.describe(`venue pages in ${language}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((value) => {
        window.localStorage.setItem('event-planner.language', value)
      }, language)
    })

    for (const [name, path] of VENUE_PAGES) {
      test(`${name} is accessible and fits the screen`, async ({ page }) => {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.locator('main')).not.toContainText(/Loading|טוען/)

        await expectNoViolations(page)
        await expectNoSidewaysScroll(page)
      })
    }

    test('the switcher and the space dialog are accessible', async ({
      page,
    }) => {
      await page.goto(VENUE_EVENTS)
      await expect(page.getByRole('article').first()).toBeVisible()
      // Portuguese opens Brazil's sample venue (D103).
      const nav = await openNavigation(page)
      await nav
        .getByRole('button', {
          name: /Grand Garden Hall|Espaço Jardim Imperial/,
        })
        .click()
      await expectNoViolations(page)

      await page.goto('/venues/org-1/spaces/spc-1-1')
      await page
        .getByRole('button', { name: /Edit Space|עריכת חלל|Editar Espaço/ })
        .click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await expectNoViolations(page)
    })
  })
}

test('a space is created and opened', async ({ page }) => {
  await page.goto('/venues/org-1/spaces')
  await page.getByRole('button', { name: 'Create Space' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Create Space' })
  await dialog.getByRole('textbox', { name: /Space Name/ }).fill('Sky Terrace')
  await dialog.getByRole('textbox', { name: /Address/ }).fill('1 Sky Road')
  await dialog.getByRole('textbox', { name: /Maximum People/ }).fill('90')
  await dialog.getByRole('button', { name: 'Create Space' }).click()

  await page.getByRole('link', { name: 'Open Space: Sky Terrace' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Sky Terrace' }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Sky Terrace' }),
  ).toBeVisible()
})

test('a Manager sees no Settings', async ({ page }) => {
  await page.goto('/venues/org-2/team')
  await expect(
    page.getByText('Only the venue owner can manage the team.'),
  ).toBeVisible()
  const nav = await openNavigation(page)
  await expect(nav.getByRole('link', { name: 'Settings' })).toHaveCount(0)
  await page.goto('/venues/org-2/settings')
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible()
})

test('the venue list fits a 320px phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a phone width')
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto(VENUE_EVENTS)
  await expect(page.getByRole('article').first()).toBeVisible()
  await expectNoSidewaysScroll(page)
})

test('a new layout gets a table placed on its plan, kept after a reload', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the plan is edited on a wider screen (D100)')
  await page.goto('/venues/org-1/spaces/spc-1-3')
  await page.getByRole('button', { name: 'Add Layout' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add Layout' })
  await dialog.getByRole('textbox', { name: /Layout Name/ }).fill('Sky Rounds')
  await dialog.getByRole('button', { name: 'Create Layout' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: /Sky Rounds/ }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Add Table' }).first().click()
  await page
    .getByRole('dialog', { name: /Add Table/ })
    .getByRole('button', { name: /Add Table/ })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByRole('button', { name: 'Edit Layout' }).click()
  await page.getByRole('button', { name: 'Place Table 1 on the plan' }).click()
  await expect(page.getByText('Every table is on the plan.')).toBeVisible()
  await page.getByRole('button', { name: 'Save Layout' }).click()
  await expect(page.getByText('The floor plan was saved.')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Edit Layout' }).click()
  await expect(page.getByText('Every table is on the plan.')).toBeVisible()
})

test('a venue event is created from a layout and listed for the venue', async ({
  page,
}) => {
  await page.goto(VENUE_EVENTS)
  await page.getByRole('link', { name: 'Create Event' }).first().click()
  await page.getByRole('button', { name: /Main Hall/ }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: /Wedding Rounds/ }).click()
  await page.getByRole('button', { name: 'Next' }).click()

  await page.getByRole('textbox', { name: /Event Name/ }).fill('Noa & Ben')
  const day = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10)
  await page.getByLabel(/^Date/).fill(day)
  await page.getByLabel(/^Start Time/).fill('19:00')
  await page.getByRole('button', { name: 'Next' }).click()

  await expect(
    page.getByRole('heading', { name: 'Review and Create' }),
  ).toBeVisible()
  await expectNoViolations(page)
  await expectNoSidewaysScroll(page)
  await page
    .getByRole('textbox', { name: /Client Email/ })
    .fill('noa@example.com')
  await page.getByRole('button', { name: 'Create Event' }).click()
  await expect(page.getByText('Event created')).toBeVisible()

  await page.getByRole('link', { name: 'Back to My Events' }).click()
  const card = page.getByRole('article').filter({ hasText: 'Noa & Ben' })
  await expect(card).toContainText('Invitation sent')

  // A venue event stays out of the personal My Events.
  await page.goto('/events')
  await expect(page.getByText('Noa & Ben')).toHaveCount(0)
})

test('a client invitation is resent, opened and accepted in the demo', async ({
  page,
}) => {
  await page.goto(VENUE_EVENTS)
  await page
    .getByRole('article')
    .filter({ hasText: 'Invitation sent' })
    .first()
    // The event's own pages; the client card is on its Permissions page.
    .getByRole('link')
    .first()
    .click()
  await expect(page).toHaveURL(/\/events\/evt-\d+\//)
  await page.goto(page.url().replace(/\/[a-z]+$/, '/permissions'))
  await expect(
    page.getByRole('heading', { level: 1, name: 'Permissions' }),
  ).toBeVisible()
  await expectNoViolations(page)
  await expectNoSidewaysScroll(page)

  // The first link stops working once a new one is sent.
  const first = await page
    .getByRole('link', { name: 'Open Invitation Link' })
    .getAttribute('href')
  await page.getByRole('button', { name: 'Resend' }).click()
  await expect(page.getByText(/A new link was sent to/)).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Open Invitation Link' }),
  ).not.toHaveAttribute('href', first ?? '')

  await page.getByRole('link', { name: 'Open Invitation Link' }).click()
  await expect(
    page.getByText('This invitation is for another email'),
  ).toBeVisible()
  await expectNoViolations(page)
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Accept as the Client' }).click()
  await expect(
    page.getByRole('heading', { name: 'Invitation Accepted' }),
  ).toBeVisible()

  await page.getByRole('link', { name: /Back to Grand Garden Hall/ }).click()
  await expect(
    page.getByRole('region', { name: 'Client' }).getByText('Client joined'),
  ).toBeVisible()

  await page.goto(first ?? '/')
  await expect(
    page.getByRole('heading', { name: 'This Invitation Is No Longer Valid' }),
  ).toBeVisible()
})

test('the demo switches to the client, whose pages are accessible', async ({
  page,
}) => {
  // From the venue's own page: it takes the client to their event.
  await page.goto('/venues/org-1/events')
  await page.getByRole('button', { name: 'View as Dana Levi' }).click()
  await expect(
    page.getByText('You’re viewing as the client (Dana Levi)'),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/events\/evt-7\/dashboard$/)
  for (const path of ['dashboard', 'settings', 'layout', 'permissions']) {
    await page.goto(`/events/evt-7/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('main')).not.toContainText(/Loading/)
    await expectNoViolations(page)
    await expectNoSidewaysScroll(page)
  }
  await page.goto('/events')
  await expect(
    page.getByRole('article').first().getByText('Managed by Grand Garden Hall'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'View as venue owner' }).click()
  await expect(page.getByText('You’re viewing as the client')).toHaveCount(0)
})

test('fewer chairs under seated guests warns the venue and tells the client', async ({
  page,
}) => {
  await page.goto('/events/evt-7/layout?view=tables')
  await page.getByRole('button', { name: 'Edit Table 1' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Edit Table 1' })
  await dialog.getByRole('spinbutton', { name: /Capacity/ }).fill('2')
  await expect(dialog.getByText(/Nobody loses a seat/)).toBeVisible()
  await expectNoViolations(page)
  await dialog
    .getByRole('textbox', { name: /Note to the client/ })
    .fill('We need the dance floor.')
  await dialog.getByRole('checkbox', { name: /I understand/ }).check()
  await dialog.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText(/Dana Levi was notified/)).toBeVisible()

  await page.goto('/events/evt-7/dashboard')
  await page.getByRole('button', { name: 'View as Dana Levi' }).click()
  const banners = page.getByRole('list', { name: 'Changes by the venue' })
  await expect(banners.getByText('We need the dance floor.')).toBeVisible()
  await expectNoViolations(page)
  await expectNoSidewaysScroll(page)
  await banners.getByRole('link', { name: 'Fix Seating' }).click()
  await expect(page).toHaveURL(/\/layout\?table=/)
})

test('the landing page offers the venue demo, and the choice opens it', async ({
  browser,
}, testInfo) => {
  // Signed out: a context of its own, without the demo this file opens.
  const context = await browser.newContext({
    ...testInfo.project.use,
  })
  const page = await context.newPage()
  await page.goto('/')
  await expect(
    page.getByRole('heading', {
      name: 'Your room, your tables. Your clients handle the guests.',
    }),
  ).toBeVisible()
  await expectNoViolations(page)
  await expectNoSidewaysScroll(page)

  await page.getByRole('button', { name: 'Try the Venue Demo' }).first().click()
  await expect(page).toHaveURL(/\/venues\/org-1\/events$/)
  await context.close()
})

test('Try Demo asks which demo, accessibly', async ({ browser }, testInfo) => {
  const context = await browser.newContext({ ...testInfo.project.use })
  const page = await context.newPage()
  await page.goto('/')
  await page.getByRole('button', { name: 'Try Demo' }).last().click()
  const dialog = page.getByRole('dialog', { name: 'Try the Demo' })
  await expect(dialog).toBeVisible()
  await expectNoViolations(page)
  await dialog.getByRole('radio', { name: /I own a venue/ }).click()
  await dialog.getByRole('button', { name: 'Start Demo' }).click()
  await expect(page).toHaveURL(/\/venues\/org-1\/events$/)
  await context.close()
})
