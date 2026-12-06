import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator'
import { LanguageDto } from '../auth/auth.dto.ts'

const MEMBER_ROLES = ['VENUE_OWNER', 'VENUE_MANAGER'] as const
type MemberRole = (typeof MEMBER_ROLES)[number]
const LANGUAGES = ['en', 'he', 'pt'] as const
type Language = (typeof LANGUAGES)[number]

/** Shapes only; the rules (lengths, email form) are in src/domain/venues.ts. */
export class OrganizationInputDto {
  @IsString()
  @MaxLength(200)
  name!: string

  @ApiProperty({ enum: LANGUAGES })
  @IsIn(LANGUAGES)
  defaultLanguage!: Language

  @ApiProperty({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  contactEmail!: string | null

  @ApiProperty({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  contactPhone!: string | null
}

export class OrganizationDto {
  id!: string
  name!: string
  @ApiProperty({ enum: LANGUAGES })
  defaultLanguage!: Language
  @ApiProperty({ type: String, nullable: true })
  contactEmail!: string | null
  @ApiProperty({ type: String, nullable: true })
  contactPhone!: string | null
}

export class WorkspaceDto {
  organization!: OrganizationDto
  /** SUPER_USER on a venue a Super User only looks at (D128). */
  @ApiProperty({ enum: [...MEMBER_ROLES, 'SUPER_USER'] })
  role!: MemberRole | 'SUPER_USER'
}

export class TeamMemberDto {
  userId!: string
  name!: string
  email!: string
  @ApiProperty({ enum: MEMBER_ROLES })
  role!: MemberRole
  @ApiProperty({ type: String, nullable: true })
  since!: string | null
  isYou!: boolean
}

export class TeamInvitationDto {
  organizationId!: string
  email!: string
  @ApiProperty({ enum: MEMBER_ROLES })
  role!: MemberRole
  sentAt!: string
}

export class TeamDto {
  members!: TeamMemberDto[]
  invitations!: TeamInvitationDto[]
}

export class InviteMemberDto extends LanguageDto {
  @IsString()
  @MaxLength(254)
  email!: string

  @ApiProperty({ enum: MEMBER_ROLES })
  @IsIn(MEMBER_ROLES)
  role!: MemberRole
}

export class MemberRoleDto {
  @ApiProperty({ enum: MEMBER_ROLES })
  @IsIn(MEMBER_ROLES)
  role!: MemberRole
}

export class InvitationEmailDto extends LanguageDto {
  @IsString()
  @MaxLength(254)
  email!: string
}

export class InviteResultDto {
  /** True when an existing account joined at once; false for an invitation. */
  joined!: boolean
}

/** A space's fields (mockup #4); the rules are in src/domain/venues.ts. */
export class SpaceInputDto {
  @IsString()
  @MaxLength(200)
  name!: string

  @IsString()
  @MaxLength(400)
  address!: string

  @IsInt()
  maxPeople!: number

  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  maxTables!: number | null

  @IsString()
  @MaxLength(80)
  timeZone!: string

  /**
   * A new photo as a `data:image/...;base64,` address, the current photo's
   * own address to keep it, null to remove it; left out, it is unchanged.
   */
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1_500_000)
  photo?: string | null
}

export class ArchivedDto {
  @IsBoolean()
  archived!: boolean
}

export class TemplateNameDto {
  @IsString()
  @MaxLength(200)
  name!: string
}
