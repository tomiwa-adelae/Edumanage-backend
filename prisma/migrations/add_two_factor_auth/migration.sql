-- Add 2FA fields to User table
ALTER TABLE "User" ADD COLUMN "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN "twoFactorSecret" TEXT;
ALTER TABLE "User" ADD COLUMN "twoFactorBackupCodes" TEXT[];

-- Add 2FA enforcement to School table
ALTER TABLE "School" ADD COLUMN "twoFactorRequired" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "School" ADD COLUMN "twoFactorEnforcedAt" TIMESTAMP(3);
ALTER TABLE "School" ADD COLUMN "twoFactorEnforcedBy" TEXT;

-- Create index for faster queries
CREATE INDEX "User_twoFactorEnabled_idx" ON "User"("twoFactorEnabled");
CREATE INDEX "School_twoFactorRequired_idx" ON "School"("twoFactorRequired");
