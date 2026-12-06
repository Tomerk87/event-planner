import { Injectable } from '@nestjs/common'
import { isUuid } from '../access/event-access.service.ts'
import { DomainError } from '../domain/errors.ts'
import {
  assertLayoutVersion,
  validateLayoutInput,
  type LayoutInput,
} from '../domain/layout.ts'
import type { User } from '../domain/models.ts'
import { validateTableInput, type TableInput } from '../domain/seating.ts'
import {
  applyLayoutToTemplate,
  emptyTemplate,
  templateFigures,
  templateTables,
  validateSpaceInput,
  validateSpacePhoto,
  validateTemplateName,
  type LayoutTemplate,
  type SpaceInput,
  type TemplateFigures,
  type VenueSpace,
} from '../domain/venues.ts'
import type { Prisma } from '../generated/prisma/client.ts'
import { PrismaService } from '../prisma/prisma.service.ts'
import { ImageStorage, imageUrl } from '../storage/image-storage.ts'
import { VenueAccessService } from './venue-access.service.ts'
import {
  TEMPLATE_PARTS,
  toSpace,
  toTemplate,
  venueEventSummaries,
  type VenueEventSummary,
} from './venue-records.ts'

type Tx = Prisma.TransactionClient

export interface SpaceSummary {
  space: VenueSpace
  layoutCount: number
  upcomingEventCount: number
  nextEvent: {
    id: string
    name: string
    startsAt: string
    timeZone: string
  } | null
}

export interface SpaceDetails {
  space: VenueSpace
  templates: {
    template: LayoutTemplate
    figures: TemplateFigures
    upcomingEventCount: number
  }[]
  upcomingEvents: (Omit<VenueEventSummary, 'templateId'> & {
    templateName: string | null
  })[]
}

export interface TemplateDetails {
  template: LayoutTemplate
  space: VenueSpace
  upcomingEventCount: number
}

const withoutTemplateId = ({
  templateId: _templateId,
  ...summary
}: VenueEventSummary): Omit<VenueEventSummary, 'templateId'> => summary

/**
 * A venue's spaces and their layout templates (V2.2, D111; mockups #3–6).
 * The same rules as the demo (frontend mockVenues.ts), checked by the shared
 * venue contract. Spaces and templates are archived, never deleted.
 */
@Injectable()
export class SpacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: VenueAccessService,
    private readonly storage: ImageStorage,
  ) {}

  /** The venue's spaces, archived ones included, by name. */
  async listSpaces(
    organizationId: string,
    user: User,
  ): Promise<SpaceSummary[]> {
    await this.access.authorize(organizationId, user, 'VIEW_VENUE')
    const [spaces, templates, events] = await Promise.all([
      this.prisma.venueSpace.findMany({ where: { organizationId } }),
      this.prisma.layoutTemplate.groupBy({
        by: ['spaceId'],
        where: { space: { organizationId }, archived: false },
        _count: { _all: true },
      }),
      venueEventSummaries(this.prisma, organizationId),
    ])
    const layoutCounts = new Map(
      templates.map((row) => [row.spaceId, row._count._all]),
    )
    return spaces
      .map((row) => {
        const upcoming = events
          .filter((item) => item.space.id === row.id && !item.isPast)
          .sort((a, b) => a.event.startsAt.localeCompare(b.event.startsAt))
        const next = upcoming[0]?.event
        return {
          space: toSpace(row),
          layoutCount: layoutCounts.get(row.id) ?? 0,
          upcomingEventCount: upcoming.length,
          nextEvent: next
            ? {
                id: next.id,
                name: next.name,
                startsAt: next.startsAt,
                timeZone: next.timeZone,
              }
            : null,
        }
      })
      .sort((a, b) => a.space.name.localeCompare(b.space.name))
  }

  async getSpace(
    organizationId: string,
    spaceId: string,
    user: User,
  ): Promise<SpaceDetails> {
    await this.access.authorize(organizationId, user, 'VIEW_VENUE')
    const row = await this.spaceRow(organizationId, spaceId)
    const space = toSpace(row)
    const [templates, events] = await Promise.all([
      this.prisma.layoutTemplate.findMany({
        where: { spaceId },
        include: TEMPLATE_PARTS,
      }),
      venueEventSummaries(this.prisma, organizationId, { spaceId }),
    ])
    const upcoming = events.filter((item) => !item.isPast)
    const sorted = templates
      .map(toTemplate)
      .sort((a, b) => a.name.localeCompare(b.name))
    return {
      space,
      templates: sorted.map((template) => ({
        template,
        figures: templateFigures(template, space),
        upcomingEventCount: upcoming.filter(
          (item) => item.templateId === template.id,
        ).length,
      })),
      upcomingEvents: upcoming.map((item) => ({
        ...withoutTemplateId(item),
        templateName:
          sorted.find((template) => template.id === item.templateId)?.name ??
          null,
      })),
    }
  }

  async createSpace(
    organizationId: string,
    input: SpaceInput,
    user: User,
  ): Promise<VenueSpace> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    const fields = validateSpaceInput(
      input,
      await this.spaceNames(organizationId, null),
    )
    const photo = validateSpacePhoto(input.photo ?? null)
    const photoKey = photo ? await this.storage.saveDataUrl(photo) : null
    try {
      return toSpace(
        await this.prisma.venueSpace.create({
          data: { ...fields, organizationId, photoKey },
        }),
      )
    } catch (error) {
      await this.storage.remove(photoKey)
      throw error
    }
  }

  /** Changes apply to new events; existing events keep their copy (D111). */
  async updateSpace(
    organizationId: string,
    spaceId: string,
    input: SpaceInput,
    user: User,
  ): Promise<VenueSpace> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    const current = await this.spaceRow(organizationId, spaceId)
    const fields = validateSpaceInput(
      input,
      await this.spaceNames(organizationId, spaceId),
    )
    const photoKey = await this.nextPicture(current.photoKey, input.photo)
    const updated = await this.prisma.venueSpace.update({
      where: { id: spaceId },
      data: { ...fields, photoKey },
    })
    if (current.photoKey !== photoKey) {
      await this.storage.remove(current.photoKey)
    }
    return toSpace(updated)
  }

  /** Archiving hides a space from new events; it never touches events. */
  async setSpaceArchived(
    organizationId: string,
    spaceId: string,
    archived: boolean,
    user: User,
  ): Promise<VenueSpace> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    await this.spaceRow(organizationId, spaceId)
    return toSpace(
      await this.prisma.venueSpace.update({
        where: { id: spaceId },
        data: { archived },
      }),
    )
  }

  async getTemplate(
    organizationId: string,
    templateId: string,
    user: User,
  ): Promise<TemplateDetails> {
    await this.access.authorize(organizationId, user, 'VIEW_VENUE')
    const template = await this.templateOf(organizationId, templateId)
    const space = toSpace(await this.spaceRow(organizationId, template.spaceId))
    const events = await venueEventSummaries(this.prisma, organizationId, {
      spaceId: template.spaceId,
    })
    return {
      template,
      space,
      upcomingEventCount: events.filter(
        (item) => item.templateId === template.id && !item.isPast,
      ).length,
    }
  }

  /** A new, empty template in a space (Add Layout). */
  async createTemplate(
    organizationId: string,
    spaceId: string,
    name: string,
    user: User,
  ): Promise<LayoutTemplate> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    await this.spaceRow(organizationId, spaceId)
    const empty = emptyTemplate(
      '',
      spaceId,
      validateTemplateName(name, await this.templateNames(spaceId, null)),
      new Date().toISOString(),
    )
    const row = await this.prisma.layoutTemplate.create({
      data: {
        spaceId,
        name: empty.name,
        roomWidth: empty.roomWidth,
        roomDepth: empty.roomDepth,
        floorImageTransparency: empty.floorImageTransparency,
        floorImageZoom: empty.floorImageZoom,
        floorImageRotation: empty.floorImageRotation,
      },
      include: TEMPLATE_PARTS,
    })
    return toTemplate(row)
  }

  async renameTemplate(
    organizationId: string,
    templateId: string,
    name: string,
    user: User,
  ): Promise<LayoutTemplate> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    const template = await this.templateOf(organizationId, templateId)
    const checked = validateTemplateName(
      name,
      await this.templateNames(template.spaceId, template.id),
    )
    return toTemplate(
      await this.prisma.layoutTemplate.update({
        where: { id: templateId },
        data: { name: checked, updatedAt: new Date() },
        include: TEMPLATE_PARTS,
      }),
    )
  }

  /** A copy in the same space, named "(2)", "(3)"… and with its own picture. */
  async duplicateTemplate(
    organizationId: string,
    templateId: string,
    user: User,
  ): Promise<LayoutTemplate> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    const source = await this.templateRow(organizationId, templateId)
    const names = new Set(await this.templateNames(source.spaceId, null))
    let name = `${source.name} (2)`
    for (let copy = 3; names.has(name); copy += 1) {
      name = `${source.name} (${copy})`
    }
    const floorImageKey = source.floorImageKey
      ? await this.storage.copy(source.floorImageKey)
      : null
    try {
      const row = await this.prisma.layoutTemplate.create({
        data: {
          spaceId: source.spaceId,
          name,
          roomWidth: source.roomWidth,
          roomDepth: source.roomDepth,
          floorImageKey,
          floorImageTransparency: source.floorImageTransparency,
          floorImageZoom: source.floorImageZoom,
          floorImageRotation: source.floorImageRotation,
          tables: {
            create: source.tables.map(
              ({ id: _id, templateId: _t, ...table }) => table,
            ),
          },
          objects: {
            create: source.objects.map(
              ({ templateId: _t, ...object }) => object,
            ),
          },
        },
        include: TEMPLATE_PARTS,
      })
      return toTemplate(row)
    } catch (error) {
      await this.storage.remove(floorImageKey)
      throw error
    }
  }

  async setTemplateArchived(
    organizationId: string,
    templateId: string,
    archived: boolean,
    user: User,
  ): Promise<LayoutTemplate> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    await this.templateRow(organizationId, templateId)
    return toTemplate(
      await this.prisma.layoutTemplate.update({
        where: { id: templateId },
        data: { archived },
        include: TEMPLATE_PARTS,
      }),
    )
  }

  /**
   * Saves the template's plan as the editor gives it. A plan made on an older
   * version is refused (LAYOUT_CHANGED). The floor picture is kept when its
   * own address comes back, replaced by a new picture, or removed with null.
   */
  async saveTemplateLayout(
    organizationId: string,
    templateId: string,
    input: LayoutInput,
    user: User,
  ): Promise<LayoutTemplate> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    let added: string | null = null
    try {
      const { template, removed } = await this.prisma.$transaction(
        async (tx) => {
          const row = await this.lockedTemplate(tx, organizationId, templateId)
          const current = toTemplate(row)
          assertLayoutVersion(input.version, current.version)
          const keep =
            row.floorImageKey !== null &&
            input.floorImage === imageUrl(row.floorImageKey)
          const fields = validateLayoutInput(
            { ...input, floorImage: keep ? null : input.floorImage },
            templateTables(current),
          )
          if (!keep && fields.floorImage !== null) {
            added = await this.storage.saveDataUrl(fields.floorImage)
          }
          const nextKey = keep ? row.floorImageKey : added
          const next = applyLayoutToTemplate(current, {
            ...fields,
            floorImage: null,
          })
          await this.write(
            tx,
            templateId,
            {
              ...next,
              version: current.version + 1,
            },
            nextKey,
          )
          return {
            template: toTemplate(
              await tx.layoutTemplate.findUniqueOrThrow({
                where: { id: templateId },
                include: TEMPLATE_PARTS,
              }),
            ),
            removed: row.floorImageKey !== nextKey ? row.floorImageKey : null,
          }
        },
      )
      await this.storage.remove(removed)
      return template
    } catch (error) {
      await this.storage.remove(added)
      throw error
    }
  }

  addTemplateTable(
    organizationId: string,
    templateId: string,
    input: TableInput,
    user: User,
  ): Promise<LayoutTemplate> {
    return this.changeTable(organizationId, templateId, null, input, user)
  }

  updateTemplateTable(
    organizationId: string,
    templateId: string,
    number: number,
    input: TableInput,
    user: User,
  ): Promise<LayoutTemplate> {
    return this.changeTable(organizationId, templateId, number, input, user)
  }

  removeTemplateTable(
    organizationId: string,
    templateId: string,
    number: number,
    user: User,
  ): Promise<LayoutTemplate> {
    return this.changeTable(organizationId, templateId, number, null, user)
  }

  /** Changes one table of a template, checked like an event's table. */
  private async changeTable(
    organizationId: string,
    templateId: string,
    number: number | null,
    input: TableInput | null,
    user: User,
  ): Promise<LayoutTemplate> {
    await this.access.authorize(organizationId, user, 'MANAGE_SPACES')
    return this.prisma.$transaction(async (tx) => {
      const row = await this.lockedTemplate(tx, organizationId, templateId)
      const template = toTemplate(row)
      const current =
        number === null
          ? null
          : (template.tables.find((table) => table.number === number) ?? null)
      if (number !== null && !current) {
        throw new DomainError('NOT_FOUND', { entity: 'table' })
      }
      let tables = template.tables
      if (input === null) {
        tables = tables.filter((table) => table.number !== number)
      } else {
        const editingId = current
          ? (templateTables(template).find((table) => table.number === number)
              ?.id ?? null)
          : null
        const fields = validateTableInput(
          input,
          templateTables(template),
          editingId,
        )
        tables = current
          ? tables.map((table) =>
              table.number === number ? { ...table, ...fields } : table,
            )
          : [...tables, { ...fields, x: null, y: null, rotation: 0 }]
      }
      await this.write(
        tx,
        templateId,
        { ...template, tables },
        row.floorImageKey,
      )
      return toTemplate(
        await tx.layoutTemplate.findUniqueOrThrow({
          where: { id: templateId },
          include: TEMPLATE_PARTS,
        }),
      )
    })
  }

  /** Stores a template whole: its fields, tables and objects. */
  private async write(
    tx: Tx,
    templateId: string,
    template: Pick<
      LayoutTemplate,
      | 'roomWidth'
      | 'roomDepth'
      | 'floorImageTransparency'
      | 'floorImageZoom'
      | 'floorImageRotation'
      | 'version'
      | 'tables'
      | 'objects'
    >,
    floorImageKey: string | null,
  ): Promise<void> {
    await tx.layoutTemplate.update({
      where: { id: templateId },
      data: {
        roomWidth: template.roomWidth,
        roomDepth: template.roomDepth,
        floorImageKey,
        floorImageTransparency: template.floorImageTransparency,
        floorImageZoom: template.floorImageZoom,
        floorImageRotation: template.floorImageRotation,
        version: template.version,
        updatedAt: new Date(),
      },
    })
    await tx.templateTable.deleteMany({ where: { templateId } })
    await tx.templateTable.createMany({
      data: template.tables.map((table) => ({ ...table, templateId })),
    })
    await tx.templateObject.deleteMany({ where: { templateId } })
    await tx.templateObject.createMany({
      data: template.objects.map((object, position) => ({
        ...object,
        templateId,
        position,
      })),
    })
  }

  /** The template, locked for this change, so two changes never interleave. */
  private async lockedTemplate(
    tx: Tx,
    organizationId: string,
    templateId: string,
  ) {
    if (!isUuid(templateId)) {
      throw new DomainError('NOT_FOUND', { entity: 'template' })
    }
    await tx.$queryRaw`SELECT id FROM "LayoutTemplate" WHERE id = ${templateId}::uuid FOR UPDATE`
    const row = await tx.layoutTemplate.findFirst({
      where: { id: templateId, space: { organizationId } },
      include: TEMPLATE_PARTS,
    })
    if (!row) {
      throw new DomainError('NOT_FOUND', { entity: 'template' })
    }
    return row
  }

  private async templateRow(organizationId: string, templateId: string) {
    if (!isUuid(templateId)) {
      throw new DomainError('NOT_FOUND', { entity: 'template' })
    }
    const row = await this.prisma.layoutTemplate.findFirst({
      where: { id: templateId, space: { organizationId } },
      include: TEMPLATE_PARTS,
    })
    if (!row) {
      throw new DomainError('NOT_FOUND', { entity: 'template' })
    }
    return row
  }

  private async templateOf(
    organizationId: string,
    templateId: string,
  ): Promise<LayoutTemplate> {
    return toTemplate(await this.templateRow(organizationId, templateId))
  }

  /** A space of this venue; any other is not found. */
  private async spaceRow(organizationId: string, spaceId: string) {
    if (!isUuid(spaceId)) {
      throw new DomainError('NOT_FOUND', { entity: 'space' })
    }
    const row = await this.prisma.venueSpace.findFirst({
      where: { id: spaceId, organizationId },
    })
    if (!row) {
      throw new DomainError('NOT_FOUND', { entity: 'space' })
    }
    return row
  }

  private async spaceNames(
    organizationId: string,
    exceptId: string | null,
  ): Promise<string[]> {
    const rows = await this.prisma.venueSpace.findMany({
      where: { organizationId, ...(exceptId ? { id: { not: exceptId } } : {}) },
      select: { name: true },
    })
    return rows.map((row) => row.name)
  }

  private async templateNames(
    spaceId: string,
    exceptId: string | null,
  ): Promise<string[]> {
    const rows = await this.prisma.layoutTemplate.findMany({
      where: { spaceId, ...(exceptId ? { id: { not: exceptId } } : {}) },
      select: { name: true },
    })
    return rows.map((row) => row.name)
  }

  /** The picture kept, replaced or removed, as an event's photo (D111). */
  private async nextPicture(
    current: string | null,
    value: string | null | undefined,
  ): Promise<string | null> {
    if (value === undefined || (current && value === imageUrl(current))) {
      return current
    }
    const picture = validateSpacePhoto(value)
    return picture ? this.storage.saveDataUrl(picture) : null
  }
}
