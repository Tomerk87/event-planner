import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import { CurrentUser } from '../auth/current-user.ts'
import { SESSION_COOKIE } from '../auth/session-token.ts'
import type { User } from '../domain/models.ts'
import { VenuesEnabledGuard } from './venues-enabled.guard.ts'
import {
  InvitationEmailDto,
  InviteMemberDto,
  InviteResultDto,
  MemberRoleDto,
  OrganizationDto,
  OrganizationInputDto,
  TeamDto,
  WorkspaceDto,
} from './venues.dto.ts'
import { VenuesService } from './venues.service.ts'

/**
 * A venue's workspace, settings and team (V2.2, Phase 35). Closed ("not
 * found") while VENUES_ENABLED is off.
 */
@ApiTags('venues')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(VenuesEnabledGuard)
@Controller('venues')
export class VenuesController {
  constructor(private readonly venues: VenuesService) {}

  /** The venues the user belongs to, by name. */
  @Get()
  listWorkspaces(@CurrentUser() user: User): Promise<WorkspaceDto[]> {
    return this.venues.listWorkspaces(user)
  }

  @Get(':organizationId')
  getWorkspace(
    @Param('organizationId') organizationId: string,
    @CurrentUser() user: User,
  ): Promise<WorkspaceDto> {
    return this.venues.getWorkspace(organizationId, user)
  }

  /** Venue Settings (D117); the Owner only. */
  @Put(':organizationId')
  updateOrganization(
    @Param('organizationId') organizationId: string,
    @Body() body: OrganizationInputDto,
    @CurrentUser() user: User,
  ): Promise<OrganizationDto> {
    return this.venues.updateOrganization(
      organizationId,
      {
        name: body.name,
        defaultLanguage: body.defaultLanguage,
        contactEmail: body.contactEmail ?? null,
        contactPhone: body.contactPhone ?? null,
      },
      user,
    )
  }

  @Get(':organizationId/team')
  getTeam(
    @Param('organizationId') organizationId: string,
    @CurrentUser() user: User,
  ): Promise<TeamDto> {
    return this.venues.getTeam(organizationId, user)
  }

  /** A member at once for an existing account, a pending invitation otherwise. */
  @Post(':organizationId/team/invitations')
  @HttpCode(200)
  inviteMember(
    @Param('organizationId') organizationId: string,
    @Body() body: InviteMemberDto,
    @CurrentUser() user: User,
  ): Promise<InviteResultDto> {
    return this.venues.inviteMember(
      organizationId,
      { email: body.email, role: body.role },
      user,
      body.language,
    )
  }

  @Post(':organizationId/team/invitations/resend')
  @HttpCode(204)
  resendMemberInvitation(
    @Param('organizationId') organizationId: string,
    @Body() body: InvitationEmailDto,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.venues.resendMemberInvitation(
      organizationId,
      body.email,
      user,
      body.language,
    )
  }

  @Post(':organizationId/team/invitations/cancel')
  @HttpCode(204)
  cancelMemberInvitation(
    @Param('organizationId') organizationId: string,
    @Body() body: InvitationEmailDto,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.venues.cancelMemberInvitation(organizationId, body.email, user)
  }

  @Put(':organizationId/team/members/:userId')
  @HttpCode(204)
  changeMemberRole(
    @Param('organizationId') organizationId: string,
    @Param('userId') userId: string,
    @Body() body: MemberRoleDto,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.venues.changeMemberRole(organizationId, userId, body.role, user)
  }

  @Delete(':organizationId/team/members/:userId')
  @HttpCode(204)
  removeMember(
    @Param('organizationId') organizationId: string,
    @Param('userId') userId: string,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.venues.removeMember(organizationId, userId, user)
  }
}
