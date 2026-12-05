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
  'workspace'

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
  })
}
