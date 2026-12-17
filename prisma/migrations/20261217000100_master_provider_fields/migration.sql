-- Two provider master forms have a dropdown we did not store (OBSERVED
-- 2026-12-17): Tambah Kelurahan has "Jenis" (Kabupaten or Kota) and Tambah
-- Layanan Pengantaran has "Service Progi" (Regular, Economy or Next Day).
-- Impact: additive only. Two nullable varchar columns, each limited by a CHECK
-- to the provider's values; existing rows stay NULL ("—" in the list).
-- Rollback: drop the two CHECK constraints and the two columns.

ALTER TABLE "villages" ADD COLUMN "area_type" VARCHAR(20);
ALTER TABLE "villages" ADD CONSTRAINT "villages_area_type_check"
  CHECK ("area_type" IS NULL OR "area_type" IN ('Kabupaten', 'Kota'));

ALTER TABLE "delivery_services" ADD COLUMN "service_progi" VARCHAR(20);
ALTER TABLE "delivery_services" ADD CONSTRAINT "delivery_services_service_progi_check"
  CHECK ("service_progi" IS NULL OR "service_progi" IN ('Regular', 'Economy', 'Next Day'));
