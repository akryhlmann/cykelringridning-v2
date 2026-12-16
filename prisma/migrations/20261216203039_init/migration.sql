-- CreateEnum
CREATE TYPE "EventStatus" AS ENUM ('CLOSED', 'REGISTRATION_OPEN', 'CHECK_IN', 'RUNNING', 'ENDED');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'CHIEF_JUDGE', 'CHECK_IN_HELPER');

-- CreateEnum
CREATE TYPE "ScoreSheetStatus" AS ENUM ('UPLOADED', 'EXTRACTED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "KongeridningStatus" AS ENUM ('ACTIVE', 'DECIDED');

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "EventStatus" NOT NULL DEFAULT 'CLOSED',
    "physicalGalgeCount" INTEGER NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgeGroup" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "minAge" INTEGER NOT NULL,
    "maxAge" INTEGER NOT NULL,
    "colorName" TEXT NOT NULL,
    "colorHex" TEXT NOT NULL,
    "numberOfRounds" INTEGER NOT NULL DEFAULT 3,
    "galgeCount" INTEGER NOT NULL,
    "participantsPerGalge" INTEGER NOT NULL DEFAULT 15,
    "heat" INTEGER NOT NULL DEFAULT 1,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AgeGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Galge" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "ageGroupId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "physicalNumber" INTEGER NOT NULL,
    "firstParticipantNumber" INTEGER NOT NULL,

    CONSTRAINT "Galge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Registration" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "ageGroupId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "birthDate" DATE NOT NULL,
    "email" TEXT NOT NULL,
    "ticketNumber" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Registration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CheckIn" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "galgeId" TEXT NOT NULL,
    "ageGroupId" TEXT NOT NULL,
    "participantNumber" INTEGER NOT NULL,
    "checkedInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CheckIn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoreSheet" (
    "id" TEXT NOT NULL,
    "galgeId" TEXT,
    "kongeridningId" TEXT,
    "photoUrl" TEXT,
    "status" "ScoreSheetStatus" NOT NULL DEFAULT 'UPLOADED',
    "aiExtraction" JSONB,
    "uploadedById" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScoreSheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoundScore" (
    "id" TEXT NOT NULL,
    "checkInId" TEXT NOT NULL,
    "scoreSheetId" TEXT,
    "round" INTEGER NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RoundScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kongeridning" (
    "id" TEXT NOT NULL,
    "ageGroupId" TEXT NOT NULL,
    "tiedPoints" INTEGER NOT NULL,
    "status" "KongeridningStatus" NOT NULL DEFAULT 'ACTIVE',
    "winnerCheckInId" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "Kongeridning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KongeridningParticipant" (
    "kongeridningId" TEXT NOT NULL,
    "checkInId" TEXT NOT NULL,

    CONSTRAINT "KongeridningParticipant_pkey" PRIMARY KEY ("kongeridningId","checkInId")
);

-- CreateTable
CREATE TABLE "KongeridningScore" (
    "id" TEXT NOT NULL,
    "kongeridningId" TEXT NOT NULL,
    "checkInId" TEXT NOT NULL,
    "scoreSheetId" TEXT,
    "round" INTEGER NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "KongeridningScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "role" "UserRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "eventId" TEXT,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventStatistics" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "eventName" TEXT NOT NULL,
    "eventDate" DATE NOT NULL,
    "registeredCount" INTEGER NOT NULL,
    "checkedInCount" INTEGER NOT NULL,
    "noShowCount" INTEGER NOT NULL,
    "kongeridningCount" INTEGER NOT NULL,
    "ageGroups" JSONB NOT NULL,
    "registrationsPerDay" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventStatistics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AgeGroup_eventId_idx" ON "AgeGroup"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "AgeGroup_eventId_name_key" ON "AgeGroup"("eventId", "name");

-- CreateIndex
CREATE INDEX "Galge_ageGroupId_idx" ON "Galge"("ageGroupId");

-- CreateIndex
CREATE UNIQUE INDEX "Galge_eventId_number_key" ON "Galge"("eventId", "number");

-- CreateIndex
CREATE INDEX "Registration_eventId_name_idx" ON "Registration"("eventId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Registration_eventId_ticketNumber_key" ON "Registration"("eventId", "ticketNumber");

-- CreateIndex
CREATE UNIQUE INDEX "CheckIn_registrationId_key" ON "CheckIn"("registrationId");

-- CreateIndex
CREATE INDEX "CheckIn_galgeId_idx" ON "CheckIn"("galgeId");

-- CreateIndex
CREATE UNIQUE INDEX "CheckIn_ageGroupId_participantNumber_key" ON "CheckIn"("ageGroupId", "participantNumber");

-- CreateIndex
CREATE INDEX "ScoreSheet_galgeId_idx" ON "ScoreSheet"("galgeId");

-- CreateIndex
CREATE INDEX "ScoreSheet_kongeridningId_idx" ON "ScoreSheet"("kongeridningId");

-- CreateIndex
CREATE UNIQUE INDEX "RoundScore_checkInId_round_key" ON "RoundScore"("checkInId", "round");

-- CreateIndex
CREATE INDEX "Kongeridning_ageGroupId_idx" ON "Kongeridning"("ageGroupId");

-- CreateIndex
CREATE UNIQUE INDEX "KongeridningScore_kongeridningId_checkInId_round_key" ON "KongeridningScore"("kongeridningId", "checkInId", "round");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "AuditLog_eventId_createdAt_idx" ON "AuditLog"("eventId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "EventStatistics_year_key" ON "EventStatistics"("year");

-- AddForeignKey
ALTER TABLE "AgeGroup" ADD CONSTRAINT "AgeGroup_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Galge" ADD CONSTRAINT "Galge_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Galge" ADD CONSTRAINT "Galge_ageGroupId_fkey" FOREIGN KEY ("ageGroupId") REFERENCES "AgeGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Registration" ADD CONSTRAINT "Registration_ageGroupId_fkey" FOREIGN KEY ("ageGroupId") REFERENCES "AgeGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "Registration"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_galgeId_fkey" FOREIGN KEY ("galgeId") REFERENCES "Galge"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_ageGroupId_fkey" FOREIGN KEY ("ageGroupId") REFERENCES "AgeGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreSheet" ADD CONSTRAINT "ScoreSheet_galgeId_fkey" FOREIGN KEY ("galgeId") REFERENCES "Galge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreSheet" ADD CONSTRAINT "ScoreSheet_kongeridningId_fkey" FOREIGN KEY ("kongeridningId") REFERENCES "Kongeridning"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreSheet" ADD CONSTRAINT "ScoreSheet_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreSheet" ADD CONSTRAINT "ScoreSheet_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoundScore" ADD CONSTRAINT "RoundScore_checkInId_fkey" FOREIGN KEY ("checkInId") REFERENCES "CheckIn"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoundScore" ADD CONSTRAINT "RoundScore_scoreSheetId_fkey" FOREIGN KEY ("scoreSheetId") REFERENCES "ScoreSheet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kongeridning" ADD CONSTRAINT "Kongeridning_ageGroupId_fkey" FOREIGN KEY ("ageGroupId") REFERENCES "AgeGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KongeridningParticipant" ADD CONSTRAINT "KongeridningParticipant_kongeridningId_fkey" FOREIGN KEY ("kongeridningId") REFERENCES "Kongeridning"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KongeridningParticipant" ADD CONSTRAINT "KongeridningParticipant_checkInId_fkey" FOREIGN KEY ("checkInId") REFERENCES "CheckIn"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KongeridningScore" ADD CONSTRAINT "KongeridningScore_kongeridningId_fkey" FOREIGN KEY ("kongeridningId") REFERENCES "Kongeridning"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KongeridningScore" ADD CONSTRAINT "KongeridningScore_checkInId_fkey" FOREIGN KEY ("checkInId") REFERENCES "CheckIn"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KongeridningScore" ADD CONSTRAINT "KongeridningScore_scoreSheetId_fkey" FOREIGN KEY ("scoreSheetId") REFERENCES "ScoreSheet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
