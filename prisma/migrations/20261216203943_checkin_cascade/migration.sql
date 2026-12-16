-- DropForeignKey
ALTER TABLE "CheckIn" DROP CONSTRAINT "CheckIn_ageGroupId_fkey";

-- DropForeignKey
ALTER TABLE "CheckIn" DROP CONSTRAINT "CheckIn_galgeId_fkey";

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_galgeId_fkey" FOREIGN KEY ("galgeId") REFERENCES "Galge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckIn" ADD CONSTRAINT "CheckIn_ageGroupId_fkey" FOREIGN KEY ("ageGroupId") REFERENCES "AgeGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
