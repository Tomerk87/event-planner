import { Injectable } from '@nestjs/common'
import { isUuid } from '../access/event-access.service.ts'
import { DomainError } from '../domain/errors.ts'
import type { User } from '../domain/models.ts'
import {
  venueCan,
  type VenueAccessRole,
  type VenueAction,
  type VenueOrganization,
} from '../domain/venues.ts'
import type { Organization } from '../generated/prisma/client.ts'
import { PrismaService } from '../prisma/prisma.service.ts'

export interface VenueContext {
  organization: Organization
  /** SUPER_USER for a Super User who isn't a member: look only (D128). */
  role: VenueAccessRole
}

export function toOrganization(row: Organization): VenueOrganization {
  return {
    id: row.id,
    name: row.name,
    defaultLanguage: row.defaultLanguage,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
  }
}

/**
 * Who the user is in a venue (D112), checked on every venue request. A venue
 * the user doesn't belong to is "not found", never "forbidden", so its
 * existence is not revealed (the same rule as for events). A Super User who
 * isn't a member reaches every venue to look, and changes nothing (D128).
 */
@Injectable()
export class VenueAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async authorize(
    organizationId: string,
    user: User,
    action: VenueAction,
  ): Promise<VenueContext> {
    if (!isUuid(organizationId)) {
      throw new DomainError('NOT_FOUND', { entity: 'venue' })
    }
    const member = await this.prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId, userId: user.id } },
      include: { organization: true },
    })
    const context: VenueContext | null = member
      ? { organization: member.organization, role: member.role }
      : await this.asSuperUser(organizationId, user)
    if (!context) {
      throw new DomainError('NOT_FOUND', { entity: 'venue' })
    }
    if (!venueCan(context.role, action)) {
      throw new DomainError('FORBIDDEN', { action })
    }
    return context
  }

  private async asSuperUser(
    organizationId: string,
    user: User,
  ): Promise<VenueContext | null> {
    if (!user.isSuperUser) {
      return null
    }
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    })
    return organization ? { organization, role: 'SUPER_USER' } : null
  }
}
