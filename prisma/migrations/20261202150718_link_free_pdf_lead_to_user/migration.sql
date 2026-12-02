-- AlterTable
ALTER TABLE "FreePdfLead" ADD COLUMN     "userId" TEXT;

-- AddForeignKey
ALTER TABLE "FreePdfLead" ADD CONSTRAINT "FreePdfLead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
