import { Injectable } from '@nestjs/common'
import { assertEmail } from '../domain/accounts.ts'
import { DomainError } from '../domain/errors.ts'
import type { User } from '../domain/models.ts'
import {
  assertCanChangeVenueMember,
  validateOrganizationInput,
  VENUE_MEMBER_ROLES,
  type OrganizationInput,
  type VenueAccessRole,
  type VenueMemberInvitation,
  type VenueMemberRole,
  type VenueOrganization,
} from '../domain/venues.ts'
import { EmailService } from '../email/email.service.ts'
import * as emails from '../email/templates.ts'
import type { EmailLanguage } from '../email/templates.ts'
import { PrismaService } from '../prisma/prisma.service.ts'
import { toOrganization, VenueAccessService } from './venue-access.service.ts'

/** A venue the user belongs to, with their role (the workspace switcher). */
export interface VenueWorkspace {
  organization: VenueOrganization
  /** SUPER_USER on a venue a Super User only looks at (D128). */
  role: VenueAccessRole
}

export interface VenueMemberSummary {
  userId: string
  name: string
  email: string
  role: VenueMemberRole
  since: string | null
  isYou: boolean
}

export interface VenueTeam {
  members: VenueMemberSummary[]
  invitations: VenueMemberInvitation[]
}

type Transaction = Parameters<Parameters<PrismaService['$transaction']>[0]>[0]

function assertMemberRole(role: string): asserts role is VenueMemberRole {
  if (!(VENUE_MEMBER_ROLES as readonly string[]).includes(role)) {
    throw new DomainError('VALIDATION', { field: 'role' })
  }
}

/**
 * The venue workspace: the user's venues, a venue's settings and its team
 * (V2.2, D112, D117). The same rules as the demo (frontend mockVenues.ts),
 * checked by the shared venue contract on both (venuesContract.ts).
 */
@Injectable()
export class VenuesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: VenueAccessService,
    private readonly email: EmailService,
  ) {}

  /** The user's venues, by name; every venue for a Super User (D128). */
  async listWorkspaces(user: User): Promise<VenueWorkspace[]> {
    const memberships = await this.prisma.organizationMember.findMany({
      where: { userId: user.id },
      include: { organization: true },
    })
    const workspaces: VenueWorkspace[] = memberships.map((member) => ({
      organization: toOrganization(member.organization),
      role: member.role,
    }))
    if (user.isSuperUser) {
      const others = await this.prisma.organization.findMany({
        where: { id: { notIn: memberships.map((m) => m.organizationId) } },
      })
      workspaces.push(
        ...others.map((organization) => ({
          organization: toOrganization(organization),
          role: 'SUPER_USER' as const,
        })),
      )
    }
    return workspaces.sort((a, b) =>
      a.organization.name.localeCompare(b.organization.name),
    )
  }

  async getWorkspace(
    organizationId: string,
    user: User,
  ): Promise<VenueWorkspace> {
    const { organization, role } = await this.access.authorize(
      organizationId,
      user,
      'VIEW_VENUE',
    )
    return { organization: toOrganization(organization), role }
  }

  /** The venue's own details (Venue Settings, D117); the Owner only. */
  async updateOrganization(
    organizationId: string,
    input: OrganizationInput,
    user: User,
  ): Promise<VenueOrganization> {
    await this.access.authorize(organizationId, user, 'MANAGE_SETTINGS')
    const details = validateOrganizationInput(input)
    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: details,
    })
    return toOrganization(updated)
  }

  /** The members, Owners first, then by name; the pending invitations, newest first. */
  async getTeam(organizationId: string, user: User): Promise<VenueTeam> {
    await this.access.authorize(organizationId, user, 'VIEW_VENUE')
    const [members, invitations] = await Promise.all([
      this.prisma.organizationMember.findMany({
        where: { organizationId },
        include: { user: true },
      }),
      this.prisma.organizationInvitation.findMany({
        where: { organizationId },
        orderBy: { sentAt: 'desc' },
      }),
    ])
    return {
      members: members
        .map((member) => ({
          userId: member.userId,
          name: member.user.name,
          email: member.user.email,
          role: member.role,
          since: member.since.toISOString(),
          isYou: member.userId === user.id,
        }))
        .sort((a, b) =>
          a.role === b.role
            ? a.name.localeCompare(b.name)
            : a.role === 'VENUE_OWNER'
              ? -1
              : 1,
        ),
      invitations: invitations.map((invitation) => ({
        organizationId,
        email: invitation.email,
        role: invitation.role,
        sentAt: invitation.sentAt.toISOString(),
      })),
    }
  }

  /**
   * Adds someone to the team: an existing account (with its email verified
   * while email is on) joins at once, as for an event (D90); any other
   * address gets a pending invitation that becomes membership when it signs
   * up. An email says which, when email is on.
   */
  async inviteMember(
    organizationId: string,
    input: { email: string; role: string },
    user: User,
    language: EmailLanguage = 'en',
  ): Promise<{ joined: boolean }> {
    const { organization } = await this.access.authorize(
      organizationId,
      user,
      'MANAGE_TEAM',
    )
    const email = assertEmail(input.email)
    const role = input.role
    assertMemberRole(role)
    const joined = await this.prisma.$transaction(async (tx) => {
      const account = await tx.user.findUnique({ where: { email } })
      if (account) {
        const member = await tx.organizationMember.findUnique({
          where: {
            organizationId_userId: { organizationId, userId: account.id },
          },
        })
        if (member) {
          throw new DomainError('ALREADY_MEMBER')
        }
      }
      const pending = await tx.organizationInvitation.findUnique({
        where: { organizationId_email: { organizationId, email } },
      })
      if (pending) {
        throw new DomainError('ALREADY_INVITED')
      }
      const verified =
        account !== null &&
        (!this.email.enabled || account.emailVerifiedAt !== null)
      if (account && verified) {
        await tx.organizationMember.create({
          data: { organizationId, userId: account.id, role },
        })
        return account
      }
      await tx.organizationInvitation.create({
        data: { organizationId, email, role },
      })
      return null
    })
    await this.sendTeamEmail(
      { email, role, venue: organization.name, organizationId },
      joined,
      user,
      language,
    )
    return { joined: joined !== null }
  }

  /** Sends a pending invitation again: its date moves to now. */
  async resendMemberInvitation(
    organizationId: string,
    emailInput: string,
    user: User,
    language: EmailLanguage = 'en',
  ): Promise<void> {
    const { organization } = await this.access.authorize(
      organizationId,
      user,
      'MANAGE_TEAM',
    )
    const invitation = await this.invitationOf(organizationId, emailInput)
    await this.prisma.organizationInvitation.update({
      where: { id: invitation.id },
      data: { sentAt: new Date() },
    })
    await this.sendTeamEmail(
      {
        email: invitation.email,
        role: invitation.role,
        venue: organization.name,
        organizationId,
      },
      null,
      user,
      language,
    )
  }

  async cancelMemberInvitation(
    organizationId: string,
    emailInput: string,
    user: User,
  ): Promise<void> {
    await this.access.authorize(organizationId, user, 'MANAGE_TEAM')
    const invitation = await this.invitationOf(organizationId, emailInput)
    await this.prisma.organizationInvitation.delete({
      where: { id: invitation.id },
    })
  }

  async changeMemberRole(
    organizationId: string,
    userId: string,
    role: string,
    user: User,
  ): Promise<void> {
    assertMemberRole(role)
    await this.changeMember(organizationId, userId, role, user)
  }

  async removeMember(
    organizationId: string,
    userId: string,
    user: User,
  ): Promise<void> {
    await this.changeMember(organizationId, userId, null, user)
  }

  /**
   * Turns the pending venue invitations of a new or newly verified account
   * into membership (called with the event invitations, auth.service.ts).
   */
  static async acceptInvitations(
    tx: Transaction,
    userId: string,
    email: string,
  ): Promise<void> {
    const invitations = await tx.organizationInvitation.findMany({
      where: { email },
    })
    if (invitations.length === 0) {
      return
    }
    await tx.organizationMember.createMany({
      data: invitations.map(({ organizationId, role }) => ({
        organizationId,
        userId,
        role,
      })),
      skipDuplicates: true,
    })
    await tx.organizationInvitation.deleteMany({ where: { email } })
  }

  /** Checks and applies a team change as the Owner, in one transaction. */
  private async changeMember(
    organizationId: string,
    userId: string,
    newRole: VenueMemberRole | null,
    user: User,
  ): Promise<void> {
    // Any member may ask; only the Owner may change (the rules say why not).
    const { role } = await this.access.authorize(
      organizationId,
      user,
      'VIEW_VENUE',
    )
    await this.prisma.$transaction(async (tx) => {
      const members = await tx.organizationMember.findMany({
        where: { organizationId },
      })
      assertCanChangeVenueMember({ userId: user.id, role }, members, {
        userId,
        newRole,
      })
      const key = { organizationId_userId: { organizationId, userId } }
      if (newRole === null) {
        await tx.organizationMember.delete({ where: key })
      } else {
        await tx.organizationMember.update({
          where: key,
          data: { role: newRole },
        })
      }
    })
  }

  private async invitationOf(organizationId: string, emailInput: string) {
    let email: string
    try {
      email = assertEmail(emailInput)
    } catch {
      throw new DomainError('NOT_FOUND', { entity: 'invitation' })
    }
    const invitation = await this.prisma.organizationInvitation.findUnique({
      where: { organizationId_email: { organizationId, email } },
    })
    if (!invitation) {
      throw new DomainError('NOT_FOUND', { entity: 'invitation' })
    }
    return invitation
  }

  /** The team email, when email is on and the address is within its limit. */
  private async sendTeamEmail(
    invite: {
      email: string
      role: VenueMemberRole
      venue: string
      organizationId: string
    },
    joined: { name: string } | null,
    user: User,
    language: EmailLanguage,
  ): Promise<void> {
    if (!this.email.enabled || !this.email.allows('venue-team', invite.email)) {
      return
    }
    const input = { inviter: user.name, venue: invite.venue, role: invite.role }
    await this.email.send({
      to: invite.email,
      ...(joined
        ? emails.venueAccessGranted(language, {
            ...input,
            name: joined.name,
            url: this.email.link(`/venues/${invite.organizationId}/events`),
          })
        : emails.venueInvitation(language, {
            ...input,
            url: this.email.link('/signup', { email: invite.email }),
          })),
    })
  }
}
