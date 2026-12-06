import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { openNavigation, uniqueEmail } from './helpers.ts'
import { createVenueFor, signUpByApi } from './realApi.ts'

/**
 * Venues with real accounts (V2.2, PLAN.md Phase 35 onwards): the venues-*
 * projects' frontend has VITE_VENUES_ENABLED and the test API has
 * VENUES_ENABLED. Each backend phase adds its own steps here.
 */

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze()
  expect(
    results.violations.map((violation) => ({
      rule: violation.id,
      elements: violation.nodes.map((node) => node.target.join(' ')),
    })),
  ).toEqual([])
}

test('a real venue Owner finds the venue, manages the team and the settings', async ({
  page,
  browser,
  baseURL,
}) => {
  const owner = await signUpByApi(page, 'Dana Levi')
  const venueName = `Grand Garden Hall ${Date.now()}`
  const organizationId = createVenueFor(owner.email, venueName)

  // The workspace switcher has the venue; it opens the venue's pages.
  await page.goto('/events')
  const nav = await openNavigation(page)
  await nav.getByRole('button', { name: /^Workspace: Personal/ }).click()
  await nav.getByRole('link', { name: new RegExp(venueName) }).click()
  await expect(page).toHaveURL(`/venues/${organizationId}/events`)

  // The team: Dana is its Owner (a table on a desktop, cards on a phone).
  await page.goto(`/venues/${organizationId}/team`)
  await expect(page.getByText(owner.email, { exact: true })).toBeVisible()
  await expect(page.getByText('You', { exact: true })).toBeVisible()
  await expectNoViolations(page)

  // A new address gets a pending invitation.
  const newcomer = uniqueEmail('newcomer')
  await page.getByRole('button', { name: 'Invite Member' }).first().click()
  let dialog = page.getByRole('dialog', { name: 'Invite Member' })
  await expect(
    dialog.getByText('Someone with an account joins at once.', {
      exact: false,
    }),
  ).toBeVisible()
  await dialog.getByRole('textbox', { name: /Email/ }).fill(newcomer)
  await dialog.getByRole('button', { name: 'Send Invitation' }).click()
  await expect(page.getByText(`Invitation sent to ${newcomer}.`)).toBeVisible()
  await expect(page.getByText(newcomer, { exact: true })).toBeVisible()

  // An existing account joins at once.
  const otherContext = await browser.newContext({ baseURL })
  const noa = await signUpByApi(await otherContext.newPage(), 'Noa Barak')
  await otherContext.close()
  await page.getByRole('button', { name: 'Invite Member' }).first().click()
  dialog = page.getByRole('dialog', { name: 'Invite Member' })
  await dialog.getByRole('textbox', { name: /Email/ }).fill(noa.email)
  await dialog.getByRole('button', { name: 'Send Invitation' }).click()
  await expect(page.getByText(`${noa.email} joined the team.`)).toBeVisible()
  await expect(page.getByText(noa.email, { exact: true })).toBeVisible()
  const team = (await (
    await page.request.get(`/api/venues/${organizationId}/team`)
  ).json()) as { members: { email: string; role: string }[] }
  expect(team.members.find((member) => member.email === noa.email)?.role).toBe(
    'VENUE_MANAGER',
  )

  // The venue's settings, saved on the server.
  await page.goto(`/venues/${organizationId}/settings`)
  const renamed = `${venueName} & Gardens`
  await page.getByRole('textbox', { name: /Venue Name/ }).fill(renamed)
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('Settings saved.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('textbox', { name: /Venue Name/ })).toHaveValue(
    renamed,
  )
  await expectNoViolations(page)
})

test('a venue another account owns is not found', async ({
  page,
  browser,
  baseURL,
}) => {
  const otherContext = await browser.newContext({ baseURL })
  const other = await signUpByApi(await otherContext.newPage(), 'Eitan Shalev')
  await otherContext.close()
  const organizationId = createVenueFor(other.email, `Seaside ${Date.now()}`)
  await signUpByApi(page, 'Sam Stone')
  await page.goto(`/venues/${organizationId}/team`)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Page not found' }),
  ).toBeVisible()
})

test('a real venue builds a space and a layout, kept on the server (Phase 36)', async ({
  page,
  isMobile,
}) => {
  const owner = await signUpByApi(page, 'Dana Levi')
  const organizationId = createVenueFor(
    owner.email,
    `Garden Hall ${Date.now()}`,
  )

  await page.goto(`/venues/${organizationId}/spaces`)
  // The sample venue has two spaces; a new one joins them.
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
  await expectNoViolations(page)

  // The plan is edited on a wider screen (D100).
  if (isMobile) {
    return
  }
  await page.getByRole('button', { name: 'Add Layout' }).click()
  const layout = page.getByRole('dialog', { name: 'Add Layout' })
  await layout.getByRole('textbox', { name: /Layout Name/ }).fill('Sky Rounds')
  await layout.getByRole('button', { name: 'Create Layout' }).click()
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
