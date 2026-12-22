-- Provider Dimensi popup (Tambah Booking, Entry AWB) keeps each koli's
-- Panjang, Lebar, Tinggi, Berat, Biaya Packing and Keterangan
-- (OBSERVED 2026-12-17). Until now only the totals were stored.
-- Impact: additive only. One nullable JSONB column on bookings and on
-- transactions, written on create when the Dimensi popup was used; older rows
-- stay NULL. The array holds at most 100 rows (validated by the app).
-- Rollback: ALTER TABLE "bookings" DROP COLUMN "dimension_rows";
--           ALTER TABLE "transactions" DROP COLUMN "dimension_rows";

ALTER TABLE "bookings" ADD COLUMN "dimension_rows" JSONB;
ALTER TABLE "transactions" ADD COLUMN "dimension_rows" JSONB;

ALTER TABLE "bookings" ADD CONSTRAINT "bookings_dimension_rows_array_check"
  CHECK ("dimension_rows" IS NULL OR jsonb_typeof("dimension_rows") = 'array');
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_dimension_rows_array_check"
  CHECK ("dimension_rows" IS NULL OR jsonb_typeof("dimension_rows") = 'array');
