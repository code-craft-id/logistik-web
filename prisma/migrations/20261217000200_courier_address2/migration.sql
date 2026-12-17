-- Provider Tambah Kurir has two address lines, Address1 and Address2
-- (OBSERVED 2026-12-17). Address1 is the existing couriers.address.
-- Impact: additive only. One nullable text column; existing couriers stay NULL.
-- Rollback: ALTER TABLE "couriers" DROP COLUMN "address2";

ALTER TABLE "couriers" ADD COLUMN "address2" TEXT;
