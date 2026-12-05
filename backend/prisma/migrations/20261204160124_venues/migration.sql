-- Venues (V2.2, D125). Only adds: new types, new tables, their indexes and
-- their references. No existing table is altered, so every event made before
-- venues stays as it was and is personal (it has no "VenueEvent" row).
-- Tested on a database holding today's data (test/migration.e2e-spec.ts).

-- CreateEnum
CREATE TYPE "VenueMemberRole" AS ENUM ('VENUE_OWNER', 'VENUE_MANAGER');

-- CreateEnum
CREATE TYPE "ClientTeamRole" AS ENUM ('CLIENT_LEAD', 'CLIENT_EDITOR', 'CLIENT_VIEWER');

-- CreateEnum
CREATE TYPE "ClientLinkStatus" AS ENUM ('OPEN', 'USED', 'REVOKED');

-- CreateEnum
CREATE TYPE "VenueNoticeKind" AS ENUM ('TABLE_REMOVED', 'TABLE_OVER_CAPACITY', 'DETAILS_CHANGED');

-- CreateEnum
CREATE TYPE "VenueDetailChange" AS ENUM ('date', 'address', 'maxAttendees');

-- CreateTable
CREATE TABLE "Organization" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "defaultLanguage" "RsvpLanguage" NOT NULL DEFAULT 'en',
    "contactEmail" TEXT,
    "contactPhone" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationMember" (
    "organizationId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "VenueMemberRole" NOT NULL,
    "since" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("organizationId","userId")
);

-- CreateTable
CREATE TABLE "OrganizationInvitation" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "role" "VenueMemberRole" NOT NULL,
    "sentAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganizationInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VenueSpace" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "maxPeople" INTEGER NOT NULL,
    "maxTables" INTEGER,
    "timeZone" TEXT NOT NULL,
    "photoKey" TEXT,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VenueSpace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LayoutTemplate" (
    "id" UUID NOT NULL,
    "spaceId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "roomWidth" INTEGER NOT NULL DEFAULT 2000,
    "roomDepth" INTEGER NOT NULL DEFAULT 1500,
    "floorImageKey" TEXT,
    "floorImageTransparency" INTEGER NOT NULL DEFAULT 40,
    "floorImageZoom" INTEGER NOT NULL DEFAULT 100,
    "floorImageRotation" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "LayoutTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplateTable" (
    "id" UUID NOT NULL,
    "templateId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "capacity" INTEGER NOT NULL,
    "shape" "TableShape" NOT NULL,
    "x" INTEGER,
    "y" INTEGER,
    "rotation" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "TemplateTable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplateObject" (
    "templateId" UUID NOT NULL,
    "id" TEXT NOT NULL,
    "kind" "VenueObjectKind" NOT NULL,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "rotation" INTEGER NOT NULL,
    "label" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "TemplateObject_pkey" PRIMARY KEY ("templateId","id")
);

-- CreateTable
CREATE TABLE "VenueEvent" (
    "eventId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "spaceId" UUID NOT NULL,
    "templateId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VenueEvent_pkey" PRIMARY KEY ("eventId")
);

-- CreateTable
CREATE TABLE "ClientInvitation" (
    "eventId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "sentAt" TIMESTAMPTZ(3) NOT NULL,
    "acceptedAt" TIMESTAMPTZ(3),
    "sentById" UUID,
    "timesSent" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "ClientInvitation_pkey" PRIMARY KEY ("eventId")
);

-- CreateTable
CREATE TABLE "ClientInvitationLink" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "sentAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "status" "ClientLinkStatus" NOT NULL DEFAULT 'OPEN',
    "usedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ClientInvitationLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientTeamMember" (
    "eventId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "role" "ClientTeamRole" NOT NULL,
    "since" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientTeamMember_pkey" PRIMARY KEY ("eventId","userId")
);

-- CreateTable
CREATE TABLE "ClientTeamInvitation" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "role" "ClientTeamRole" NOT NULL,
    "sentAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientTeamInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VenueNotice" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "kind" "VenueNoticeKind" NOT NULL,
    "tableId" UUID,
    "tableNumber" INTEGER,
    "parties" INTEGER NOT NULL DEFAULT 0,
    "people" INTEGER NOT NULL DEFAULT 0,
    "guestIds" UUID[] DEFAULT ARRAY[]::UUID[],
    "changes" "VenueDetailChange"[] DEFAULT ARRAY[]::"VenueDetailChange"[],
    "note" TEXT,
    "actorName" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "handledAt" TIMESTAMPTZ(3),

    CONSTRAINT "VenueNotice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VenueNoticeRead" (
    "noticeId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "readAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VenueNoticeRead_pkey" PRIMARY KEY ("noticeId","userId")
);

-- CreateIndex
CREATE INDEX "OrganizationMember_userId_idx" ON "OrganizationMember"("userId");

-- CreateIndex
CREATE INDEX "OrganizationInvitation_email_idx" ON "OrganizationInvitation"("email");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationInvitation_organizationId_email_key" ON "OrganizationInvitation"("organizationId", "email");

-- CreateIndex
CREATE INDEX "VenueSpace_organizationId_idx" ON "VenueSpace"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "VenueSpace_id_organizationId_key" ON "VenueSpace"("id", "organizationId");

-- CreateIndex
CREATE INDEX "LayoutTemplate_spaceId_idx" ON "LayoutTemplate"("spaceId");

-- CreateIndex
CREATE UNIQUE INDEX "TemplateTable_templateId_number_key" ON "TemplateTable"("templateId", "number");

-- CreateIndex
CREATE INDEX "VenueEvent_organizationId_idx" ON "VenueEvent"("organizationId");

-- CreateIndex
CREATE INDEX "VenueEvent_spaceId_idx" ON "VenueEvent"("spaceId");

-- CreateIndex
CREATE UNIQUE INDEX "ClientInvitationLink_tokenHash_key" ON "ClientInvitationLink"("tokenHash");

-- CreateIndex
CREATE INDEX "ClientInvitationLink_eventId_idx" ON "ClientInvitationLink"("eventId");

-- CreateIndex
CREATE INDEX "ClientTeamMember_userId_idx" ON "ClientTeamMember"("userId");

-- CreateIndex
CREATE INDEX "ClientTeamInvitation_email_idx" ON "ClientTeamInvitation"("email");

-- CreateIndex
CREATE UNIQUE INDEX "ClientTeamInvitation_eventId_email_key" ON "ClientTeamInvitation"("eventId", "email");

-- CreateIndex
CREATE INDEX "VenueNotice_eventId_createdAt_idx" ON "VenueNotice"("eventId", "createdAt");

-- CreateIndex
CREATE INDEX "VenueNoticeRead_userId_idx" ON "VenueNoticeRead"("userId");

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationInvitation" ADD CONSTRAINT "OrganizationInvitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueSpace" ADD CONSTRAINT "VenueSpace_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LayoutTemplate" ADD CONSTRAINT "LayoutTemplate_spaceId_fkey" FOREIGN KEY ("spaceId") REFERENCES "VenueSpace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplateTable" ADD CONSTRAINT "TemplateTable_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "LayoutTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplateObject" ADD CONSTRAINT "TemplateObject_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "LayoutTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueEvent" ADD CONSTRAINT "VenueEvent_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueEvent" ADD CONSTRAINT "VenueEvent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueEvent" ADD CONSTRAINT "VenueEvent_spaceId_organizationId_fkey" FOREIGN KEY ("spaceId", "organizationId") REFERENCES "VenueSpace"("id", "organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueEvent" ADD CONSTRAINT "VenueEvent_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "LayoutTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientInvitation" ADD CONSTRAINT "ClientInvitation_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "VenueEvent"("eventId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientInvitation" ADD CONSTRAINT "ClientInvitation_sentById_fkey" FOREIGN KEY ("sentById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientInvitationLink" ADD CONSTRAINT "ClientInvitationLink_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "VenueEvent"("eventId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientTeamMember" ADD CONSTRAINT "ClientTeamMember_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "VenueEvent"("eventId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientTeamMember" ADD CONSTRAINT "ClientTeamMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientTeamInvitation" ADD CONSTRAINT "ClientTeamInvitation_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "VenueEvent"("eventId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueNotice" ADD CONSTRAINT "VenueNotice_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueNoticeRead" ADD CONSTRAINT "VenueNoticeRead_noticeId_fkey" FOREIGN KEY ("noticeId") REFERENCES "VenueNotice"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VenueNoticeRead" ADD CONSTRAINT "VenueNoticeRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The database's own ranges, as for events (the application applies the
-- adjustable limits within them, D110).
ALTER TABLE "VenueSpace"
  ADD CONSTRAINT "VenueSpace_maxPeople_range" CHECK ("maxPeople" BETWEEN 1 AND 100000),
  ADD CONSTRAINT "VenueSpace_maxTables_range" CHECK ("maxTables" IS NULL OR "maxTables" BETWEEN 1 AND 10000);

ALTER TABLE "LayoutTemplate"
  ADD CONSTRAINT "LayoutTemplate_roomWidth_range" CHECK ("roomWidth" BETWEEN 300 AND 20000),
  ADD CONSTRAINT "LayoutTemplate_roomDepth_range" CHECK ("roomDepth" BETWEEN 300 AND 20000),
  ADD CONSTRAINT "LayoutTemplate_floorImageTransparency_range" CHECK ("floorImageTransparency" BETWEEN 0 AND 90),
  ADD CONSTRAINT "LayoutTemplate_floorImageZoom_range" CHECK ("floorImageZoom" BETWEEN 25 AND 400),
  ADD CONSTRAINT "LayoutTemplate_floorImageRotation_range" CHECK ("floorImageRotation" BETWEEN -180 AND 180),
  ADD CONSTRAINT "LayoutTemplate_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "TemplateTable"
  ADD CONSTRAINT "TemplateTable_number_range" CHECK ("number" BETWEEN 1 AND 9999),
  ADD CONSTRAINT "TemplateTable_capacity_range" CHECK ("capacity" BETWEEN 1 AND 1000);

ALTER TABLE "ClientInvitation"
  ADD CONSTRAINT "ClientInvitation_timesSent_positive" CHECK ("timesSent" >= 1);

ALTER TABLE "ClientInvitationLink"
  ADD CONSTRAINT "ClientInvitationLink_expires_after_sent" CHECK ("expiresAt" > "sentAt"),
  ADD CONSTRAINT "ClientInvitationLink_used_when_used" CHECK (("status" = 'USED') = ("usedAt" IS NOT NULL));

-- The lead is the client who accepted; the lead invites only editors and viewers.
ALTER TABLE "ClientTeamInvitation"
  ADD CONSTRAINT "ClientTeamInvitation_not_lead" CHECK ("role" <> 'CLIENT_LEAD');

ALTER TABLE "VenueNotice"
  ADD CONSTRAINT "VenueNotice_counts_nonnegative" CHECK ("parties" >= 0 AND "people" >= 0),
  ADD CONSTRAINT "VenueNotice_note_length" CHECK ("note" IS NULL OR char_length("note") BETWEEN 1 AND 300);
