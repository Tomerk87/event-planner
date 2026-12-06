import { describe, expect, it } from 'vitest'
import { DomainError, type DomainErrorCode } from '../../domain/errors.ts'
import type { VenuesService } from './index.ts'

/**
 * The venue part of the provider contract (V2.2): the same tests on the demo
 * and on the real API, from the same sample data (the demo's generator, seeded
 * into the test database by backend/test/contract-seed.ts on the API).
 *
 * Each backend phase builds one area on the server and switches it on for the
 * API (`api-test/venues.test.ts`); the demo passes every area already. An area
 * not switched on is skipped, so it is never run against a server that lacks it.
 */
export type VenueArea =
  /** Phase 35: the user's venues, their settings and team. */
  | 'workspace'
  /** Phase 36: spaces and layout templates. */
  | 'spaces'

/** The people of the sample venue (Grand Garden Hall, the demo's org-1). */
export type VenuePerson =
  /** Owner of Grand Garden Hall, Manager at Seaside Terrace (org-2). */
  | 'owner'
  /** Manager at Grand Garden Hall only. */
  | 'manager'
  /** A client lead, who belongs to no venue. */
  | 'outsider'

export interface VenueContractSetup {
  /** The venue operations as this person, signed in. */
  as(person: VenuePerson): Promise<VenuesService>
  /** The provider's id of a sample record, from the dataset's id. */
  id(demoId: string): string
  /** The sign-in email of a person. */
  emailOf(person: VenuePerson): string
}

async function codeOf(
  action: Promise<unknown>,
): Promise<DomainErrorCode | 'NO_ERROR'> {
  try {
    await action
  } catch (error) {
    if (error instanceof DomainError) {
      return error.code
    }
    throw error
  }
  return 'NO_ERROR'
}

export function describeVenuesContract(
  name: string,
  setup: () => Promise<VenueContractSetup>,
  areas: readonly VenueArea[],
): void {
  const area = (which: VenueArea) => describe.skipIf(!areas.includes(which))

  describe(`venues contract: ${name}`, () => {
    area('workspace')('the workspace (Phase 35)', () => {
      it('lists the venues a person belongs to, by name, with their role', async () => {
        const t = await setup()
        const summary = async (person: VenuePerson) =>
          (await (await t.as(person)).listWorkspaces()).map(
            ({ organization, role }) => [organization.name, role],
          )
        expect(await summary('owner')).toEqual([
          ['Grand Garden Hall', 'VENUE_OWNER'],
          ['Seaside Terrace', 'VENUE_MANAGER'],
        ])
        expect(await summary('manager')).toEqual([
          ['Grand Garden Hall', 'VENUE_MANAGER'],
        ])
        expect(await summary('outsider')).toEqual([])
      })

      it('reaches no venue the person does not belong to', async () => {
        const t = await setup()
        const outsider = await t.as('outsider')
        const manager = await t.as('manager')
        // Each asked in turn, so no refusal goes unobserved.
        for (const action of [
          () => outsider.getWorkspace(t.id('org-1')),
          () => outsider.getTeam(t.id('org-1')),
          () => manager.getWorkspace(t.id('org-2')),
          () => manager.getTeam(t.id('org-2')),
        ]) {
          expect(await codeOf(action())).toBe('NOT_FOUND')
        }
      })

      it('lists the team, Owners first, then by name, and the pending invitations', async () => {
        const t = await setup()
        const team = await (await t.as('owner')).getTeam(t.id('org-1'))
        expect(
          team.members.map((member) => [
            member.name,
            member.role,
            member.isYou,
          ]),
        ).toEqual([
          ['Alex Morgan', 'VENUE_OWNER', true],
          ['Eitan Shalev', 'VENUE_MANAGER', false],
          ['Noa Barak', 'VENUE_MANAGER', false],
        ])
        expect(team.invitations.map((invitation) => invitation.email)).toEqual([
          'daniel.mor@example.com',
        ])
      })

      it('lets a Manager see the team and settings, but change neither', async () => {
        const t = await setup()
        const manager = await t.as('manager')
        const org = t.id('org-1')
        expect((await manager.getWorkspace(org)).role).toBe('VENUE_MANAGER')
        expect((await manager.getTeam(org)).members).toHaveLength(3)
        expect(
          await codeOf(
            manager.inviteMember(org, {
              email: 'new@example.com',
              role: 'VENUE_MANAGER',
            }),
          ),
        ).toBe('FORBIDDEN')
        expect(
          await codeOf(
            manager.updateOrganization(org, {
              name: 'Renamed',
              defaultLanguage: 'en',
              contactEmail: null,
              contactPhone: null,
            }),
          ),
        ).toBe('FORBIDDEN')
      })

      it('saves the venue’s settings as the Owner (D117)', async () => {
        const t = await setup()
        const owner = await t.as('owner')
        const org = t.id('org-1')
        expect(
          await owner.updateOrganization(org, {
            name: 'Grand Garden Hall & Gardens',
            defaultLanguage: 'he',
            contactEmail: 'Hello@Example.com',
            contactPhone: '',
          }),
        ).toMatchObject({
          name: 'Grand Garden Hall & Gardens',
          defaultLanguage: 'he',
          contactEmail: 'hello@example.com',
          contactPhone: null,
        })
        expect(
          (await (await t.as('manager')).getWorkspace(org)).organization.name,
        ).toBe('Grand Garden Hall & Gardens')
      })

      it('invites, resends and cancels as the Owner, refusing duplicates', async () => {
        const t = await setup()
        const owner = await t.as('owner')
        const org = t.id('org-1')
        expect(
          await owner.inviteMember(org, {
            email: ' New.Person@Example.com ',
            role: 'VENUE_MANAGER',
          }),
        ).toEqual({ joined: false })
        expect(
          (await owner.getTeam(org)).invitations.map((i) => i.email),
        ).toContain('new.person@example.com')
        expect(
          await codeOf(
            owner.inviteMember(org, {
              email: 'new.person@example.com',
              role: 'VENUE_OWNER',
            }),
          ),
        ).toBe('ALREADY_INVITED')
        expect(
          await codeOf(
            owner.inviteMember(org, {
              email: 'noa.barak@example.com',
              role: 'VENUE_MANAGER',
            }),
          ),
        ).toBe('ALREADY_MEMBER')
        await owner.resendMemberInvitation(org, 'new.person@example.com')
        await owner.cancelMemberInvitation(org, 'new.person@example.com')
        expect(
          (await owner.getTeam(org)).invitations.map((i) => i.email),
        ).not.toContain('new.person@example.com')
      })

      it('adds an existing account at once, without a pending invitation', async () => {
        const t = await setup()
        const owner = await t.as('owner')
        const org = t.id('org-1')
        expect(
          await owner.inviteMember(org, {
            email: t.emailOf('outsider').toUpperCase(),
            role: 'VENUE_MANAGER',
          }),
        ).toEqual({ joined: true })
        const team = await owner.getTeam(org)
        expect(team.invitations.map((i) => i.email)).not.toContain(
          t.emailOf('outsider'),
        )
        const added = team.members.find(
          (member) => member.email === t.emailOf('outsider'),
        )
        expect(added?.role).toBe('VENUE_MANAGER')
        expect(
          (await (await t.as('outsider')).listWorkspaces()).map(
            ({ organization, role }) => [organization.name, role],
          ),
        ).toEqual([['Grand Garden Hall', 'VENUE_MANAGER']])
      })

      it('changes a role and removes a member, but never oneself', async () => {
        const t = await setup()
        const owner = await t.as('owner')
        const org = t.id('org-1')
        const team = await owner.getTeam(org)
        const me = team.members.find((member) => member.isYou)!
        const noa = team.members.find((member) => member.name === 'Noa Barak')!
        await owner.changeMemberRole(org, noa.userId, 'VENUE_OWNER')
        expect(
          (await owner.getTeam(org)).members.find(
            (member) => member.userId === noa.userId,
          )?.role,
        ).toBe('VENUE_OWNER')
        await owner.removeMember(org, noa.userId)
        expect(
          (await owner.getTeam(org)).members.some(
            (member) => member.userId === noa.userId,
          ),
        ).toBe(false)
        // Removed, Noa reaches the venue no more.
        expect(await codeOf((await t.as('manager')).getWorkspace(org))).toBe(
          'NOT_FOUND',
        )
        expect(await codeOf(owner.removeMember(org, me.userId))).toBe(
          'SELF_PERMISSION',
        )
      })
    })

    area('spaces')('spaces and layout templates (Phase 36)', () => {
      const SPACE = {
        name: 'Lakeside Terrace',
        address: '1 Lake Road',
        maxPeople: 80,
        maxTables: null,
        timeZone: 'Asia/Jerusalem',
      }

      it('lists the venue’s spaces by name, with their layouts', async () => {
        const t = await setup()
        const spaces = await (await t.as('manager')).listSpaces(t.id('org-1'))
        expect(
          spaces.map(({ space, layoutCount }) => [
            space.name,
            space.archived,
            layoutCount,
          ]),
        ).toEqual([
          ['Garden', false, 2],
          ['Main Hall', false, 3],
          ['Rooftop Lounge', false, 0],
          ['Winter Pavilion', true, 1],
        ])
        const main = spaces.find(({ space }) => space.name === 'Main Hall')!
        const details = await (
          await t.as('owner')
        ).getSpace(t.id('org-1'), main.space.id)
        expect(
          details.templates.map(({ template, figures }) => [
            template.name,
            template.archived,
            figures.tables > 0,
          ]),
        ).toEqual([
          ['Bar Mitzvah Mixed', false, true],
          ['Classic Rounds', true, true],
          ['Gala Long Tables', false, true],
          ['Wedding Rounds', false, true],
        ])
      })

      it('creates, changes and archives a space, with a unique name', async () => {
        const t = await setup()
        const manager = await t.as('manager')
        const org = t.id('org-1')
        const created = await manager.createSpace(org, {
          ...SPACE,
          name: '  Lakeside Terrace ',
        })
        expect(created).toMatchObject({
          name: 'Lakeside Terrace',
          archived: false,
        })
        await expect(
          manager.createSpace(org, { ...SPACE, name: 'main hall' }),
        ).rejects.toMatchObject({
          code: 'VALIDATION',
          details: { field: 'name', reason: 'duplicate' },
        })
        expect(
          await manager.updateSpace(org, created.id, {
            ...SPACE,
            maxPeople: 120,
          }),
        ).toMatchObject({ maxPeople: 120 })
        expect(
          (await manager.setSpaceArchived(org, created.id, true)).archived,
        ).toBe(true)
      })

      it('builds a template: tables, its plan, a stale save refused, and a copy', async () => {
        const t = await setup()
        const owner = await t.as('owner')
        const org = t.id('org-1')
        const space = await owner.createSpace(org, SPACE)
        const template = await owner.createTemplate(org, space.id, ' Rounds ')
        expect(template).toMatchObject({
          name: 'Rounds',
          version: 0,
          tables: [],
        })
        await owner.addTemplateTable(org, template.id, {
          number: 1,
          capacity: 10,
          shape: 'CIRCLE',
        })
        const withTwo = await owner.addTemplateTable(org, template.id, {
          number: 2,
          capacity: 8,
          shape: 'SQUARE',
        })
        expect(withTwo.tables.map((table) => table.number)).toEqual([1, 2])
        await expect(
          owner.addTemplateTable(org, template.id, {
            number: 2,
            capacity: 8,
            shape: 'SQUARE',
          }),
        ).rejects.toMatchObject({ code: 'DUPLICATE_TABLE_NUMBER' })
        const changed = await owner.updateTemplateTable(org, template.id, 2, {
          number: 2,
          capacity: 12,
          shape: 'RECTANGLE',
        })
        expect(changed.tables[1]).toMatchObject({ capacity: 12 })
        const plan = {
          version: 0,
          roomWidth: 2400,
          roomDepth: 1800,
          floorImage: null,
          floorImageTransparency: 40,
          floorImageZoom: 100,
          floorImageRotation: 0,
          placements: [
            { tableId: `${template.id}#1`, x: 400, y: 300, rotation: 0 },
          ],
          objects: [],
        }
        const saved = await owner.saveTemplateLayout(org, template.id, plan)
        expect(saved).toMatchObject({ version: 1, roomWidth: 2400 })
        expect(saved.tables[0]).toMatchObject({ number: 1, x: 400, y: 300 })
        await expect(
          owner.saveTemplateLayout(org, template.id, plan),
        ).rejects.toMatchObject({ code: 'LAYOUT_CHANGED' })
        const withOne = await owner.removeTemplateTable(org, template.id, 2)
        expect(withOne.tables.map((table) => table.number)).toEqual([1])

        const copy = await owner.duplicateTemplate(org, template.id)
        expect(copy).toMatchObject({ name: 'Rounds (2)', version: 0 })
        expect(copy.tables).toEqual(withOne.tables)
        expect((await owner.renameTemplate(org, copy.id, 'Gala')).name).toBe(
          'Gala',
        )
        expect(
          (await owner.setTemplateArchived(org, copy.id, true)).archived,
        ).toBe(true)
        const details = await owner.getTemplate(org, template.id)
        expect(details).toMatchObject({
          template: { id: template.id, name: 'Rounds' },
          space: { id: space.id },
          upcomingEventCount: 0,
        })
      })

      it('reaches no other venue’s spaces', async () => {
        const t = await setup()
        const manager = await t.as('manager')
        const outsider = await t.as('outsider')
        const mine = await (await t.as('owner')).listSpaces(t.id('org-1'))
        const spaceId = mine[0]!.space.id
        for (const action of [
          () => outsider.listSpaces(t.id('org-1')),
          () => outsider.getSpace(t.id('org-1'), spaceId),
          () => manager.listSpaces(t.id('org-2')),
          () => manager.createSpace(t.id('org-2'), SPACE),
        ]) {
          expect(await codeOf(action())).toBe('NOT_FOUND')
        }
      })
    })
  })
}
