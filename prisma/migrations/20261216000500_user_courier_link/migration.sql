-- Optional link from a login account to one Master Kurir record, as in the
-- provider app (OBSERVED 2026-12-16, logistik-web-audit/banding-web-asli.md):
-- the Manajemen User add/edit form has a non-required "Courier" select from
-- Master Kurir, and the link is stored on the user, not on the courier.
-- One courier can be linked to at most one account (unique index; NULLs are
-- not counted). The link does not change pickup confirmation or scan rules.
-- Impact: new nullable column, every existing account stays unlinked.
-- Rollback: forward-fix (drop the foreign key, the index and the column).

-- AlterTable
ALTER TABLE "auth_users" ADD COLUMN     "courier_id" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "auth_users_courier_id_key" ON "auth_users"("courier_id");

-- AddForeignKey
ALTER TABLE "auth_users" ADD CONSTRAINT "auth_users_courier_id_fkey" FOREIGN KEY ("courier_id") REFERENCES "couriers"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
