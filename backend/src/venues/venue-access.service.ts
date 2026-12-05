import { Injectable } from '@nestjs/common'
import { isUuid } from '../access/event-access.service.ts'
import { DomainError } from '../domain/errors.ts'
import type { User } from '../domain/models.ts'
import {
  venueCan,
  type VenueAction,
  type VenueMemberRole,
  type VenueOrganization,
} from '../domain/venues.ts'
import type { Organization } from '../generated/prisma/client.ts'
import { PrismaService } from '../prisma/prisma.service.ts'

export interface VenueContext {
  organization: Organization
  role: VenueMemberRole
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
 * existence is not revealed (the same rule as for events). Belonging is the
 * only way in: a Super User has no venue access of their own.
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
    if (!member) {
      throw new DomainError('NOT_FOUND', { entity: 'venue' })
    }
    if (!venueCan(member.role, action)) {
      throw new DomainError('FORBIDDEN', { action })
    }
    return { organization: member.organization, role: member.role }
  }
}
