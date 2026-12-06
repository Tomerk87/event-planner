import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import { CurrentUser } from '../auth/current-user.ts'
import { SESSION_COOKIE } from '../auth/session-token.ts'
import { DomainError } from '../domain/errors.ts'
import type { LayoutTemplate } from '../domain/venues.ts'
import type { VenueSpace } from '../domain/venues.ts'
import type { User } from '../domain/models.ts'
import { LayoutInputDto } from '../layout/layout.dto.ts'
import { TableInputDto } from '../tables/tables.dto.ts'
import { VenuesEnabledGuard } from './venues-enabled.guard.ts'
import { ArchivedDto, SpaceInputDto, TemplateNameDto } from './venues.dto.ts'
import {
  SpacesService,
  type SpaceDetails,
  type SpaceSummary,
  type TemplateDetails,
} from './spaces.service.ts'

/** A table's number from the address; anything else matches no table. */
function tableNumber(value: string): number {
  const number = Number(value)
  if (!Number.isInteger(number)) {
    throw new DomainError('NOT_FOUND', { entity: 'table' })
  }
  return number
}

/**
 * A venue's spaces and layout templates (V2.2, Phase 36). Closed ("not
 * found") while VENUES_ENABLED is off.
 */
@ApiTags('venues')
@ApiCookieAuth(SESSION_COOKIE)
@UseGuards(VenuesEnabledGuard)
@Controller('venues/:organizationId')
export class SpacesController {
  constructor(private readonly spaces: SpacesService) {}

  @Get('spaces')
  listSpaces(
    @Param('organizationId') organizationId: string,
    @CurrentUser() user: User,
  ): Promise<SpaceSummary[]> {
    return this.spaces.listSpaces(organizationId, user)
  }

  @Post('spaces')
  createSpace(
    @Param('organizationId') organizationId: string,
    @Body() body: SpaceInputDto,
    @CurrentUser() user: User,
  ): Promise<VenueSpace> {
    return this.spaces.createSpace(organizationId, body, user)
  }

  @Get('spaces/:spaceId')
  getSpace(
    @Param('organizationId') organizationId: string,
    @Param('spaceId') spaceId: string,
    @CurrentUser() user: User,
  ): Promise<SpaceDetails> {
    return this.spaces.getSpace(organizationId, spaceId, user)
  }

  @Put('spaces/:spaceId')
  updateSpace(
    @Param('organizationId') organizationId: string,
    @Param('spaceId') spaceId: string,
    @Body() body: SpaceInputDto,
    @CurrentUser() user: User,
  ): Promise<VenueSpace> {
    return this.spaces.updateSpace(organizationId, spaceId, body, user)
  }

  @Put('spaces/:spaceId/archived')
  setSpaceArchived(
    @Param('organizationId') organizationId: string,
    @Param('spaceId') spaceId: string,
    @Body() body: ArchivedDto,
    @CurrentUser() user: User,
  ): Promise<VenueSpace> {
    return this.spaces.setSpaceArchived(
      organizationId,
      spaceId,
      body.archived,
      user,
    )
  }

  @Post('spaces/:spaceId/templates')
  createTemplate(
    @Param('organizationId') organizationId: string,
    @Param('spaceId') spaceId: string,
    @Body() body: TemplateNameDto,
    @CurrentUser() user: User,
  ): Promise<LayoutTemplate> {
    return this.spaces.createTemplate(organizationId, spaceId, body.name, user)
  }

  @Get('templates/:templateId')
  getTemplate(
    @Param('organizationId') organizationId: string,
    @Param('templateId') templateId: string,
    @CurrentUser() user: User,
  ): Promise<TemplateDetails> {
    return this.spaces.getTemplate(organizationId, templateId, user)
  }

  @Put('templates/:templateId/name')
  renameTemplate(
    @Param('organizationId') organizationId: string,
    @Param('templateId') templateId: string,
    @Body() body: TemplateNameDto,
    @CurrentUser() user: User,
  ): Promise<LayoutTemplate> {
    return this.spaces.renameTemplate(
      organizationId,
      templateId,
      body.name,
      user,
    )
  }

  @Post('templates/:templateId/duplicate')
  duplicateTemplate(
    @Param('organizationId') organizationId: string,
    @Param('templateId') templateId: string,
    @CurrentUser() user: User,
  ): Promise<LayoutTemplate> {
    return this.spaces.duplicateTemplate(organizationId, templateId, user)
  }

  @Put('templates/:templateId/archived')
  setTemplateArchived(
    @Param('organizationId') organizationId: string,
    @Param('templateId') templateId: string,
    @Body() body: ArchivedDto,
    @CurrentUser() user: User,
  ): Promise<LayoutTemplate> {
    return this.spaces.setTemplateArchived(
      organizationId,
      templateId,
      body.archived,
      user,
    )
  }

  @Put('templates/:templateId/layout')
  saveTemplateLayout(
    @Param('organizationId') organizationId: string,
    @Param('templateId') templateId: string,
    @Body() body: LayoutInputDto,
    @CurrentUser() user: User,
  ): Promise<LayoutTemplate> {
    return this.spaces.saveTemplateLayout(
      organizationId,
      templateId,
      body,
      user,
    )
  }

  @Post('templates/:templateId/tables')
  addTemplateTable(
    @Param('organizationId') organizationId: string,
    @Param('templateId') templateId: string,
    @Body() body: TableInputDto,
    @CurrentUser() user: User,
  ): Promise<LayoutTemplate> {
    return this.spaces.addTemplateTable(organizationId, templateId, body, user)
  }

  @Put('templates/:templateId/tables/:number')
  updateTemplateTable(
    @Param('organizationId') organizationId: string,
    @Param('templateId') templateId: string,
    @Param('number') number: string,
    @Body() body: TableInputDto,
    @CurrentUser() user: User,
  ): Promise<LayoutTemplate> {
    return this.spaces.updateTemplateTable(
      organizationId,
      templateId,
      tableNumber(number),
      body,
      user,
    )
  }

  @Delete('templates/:templateId/tables/:number')
  removeTemplateTable(
    @Param('organizationId') organizationId: string,
    @Param('templateId') templateId: string,
    @Param('number') number: string,
    @CurrentUser() user: User,
  ): Promise<LayoutTemplate> {
    return this.spaces.removeTemplateTable(
      organizationId,
      templateId,
      tableNumber(number),
      user,
    )
  }
}
