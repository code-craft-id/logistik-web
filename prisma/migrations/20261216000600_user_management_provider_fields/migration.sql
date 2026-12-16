-- Manajemen User fields of the provider app (OBSERVED 2026-12-16 on the
-- provider "Tambah User Management" form, logistik-web-audit/banding-web-asli.md):
-- Code Initial, First Name, Last Name, Foto, Customer, Vendor, Marketing and
-- Level. None of them is marked required there, so every column is nullable.
-- "name" stays the full name read by Better Auth; first_name is filled from it
-- for existing accounts so the edit form shows something.
-- Customer, Vendor, Marketing and Level are labels only: access still comes
-- from Group User permissions and allowed branches.
-- Impact: new nullable columns, one new enum, one backfill of first_name.
-- Rollback: forward-fix (drop the foreign keys, indexes, columns and enum).

-- CreateEnum
CREATE TYPE "user_level" AS ENUM ('ADMINISTRATOR', 'BRANCH');

-- AlterTable
ALTER TABLE "auth_users" ADD COLUMN     "code_initial" VARCHAR(20),
ADD COLUMN     "customer_id" INTEGER,
ADD COLUMN     "first_name" VARCHAR(100),
ADD COLUMN     "image_public_id" TEXT,
ADD COLUMN     "last_name" VARCHAR(100),
ADD COLUMN     "level" "user_level",
ADD COLUMN     "marketing_person_id" INTEGER,
ADD COLUMN     "vendor_id" INTEGER;

-- Backfill: existing accounts keep their full name as First Name.
UPDATE "auth_users" SET "first_name" = LEFT("name", 100) WHERE "first_name" IS NULL;

-- CreateIndex
CREATE INDEX "auth_users_customer_id_idx" ON "auth_users"("customer_id");

-- CreateIndex
CREATE INDEX "auth_users_vendor_id_idx" ON "auth_users"("vendor_id");

-- CreateIndex
CREATE INDEX "auth_users_marketing_person_id_idx" ON "auth_users"("marketing_person_id");

-- AddForeignKey
ALTER TABLE "auth_users" ADD CONSTRAINT "auth_users_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "auth_users" ADD CONSTRAINT "auth_users_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "auth_users" ADD CONSTRAINT "auth_users_marketing_person_id_fkey" FOREIGN KEY ("marketing_person_id") REFERENCES "marketing_people"("id") ON DELETE SET NULL ON UPDATE RESTRICT;
