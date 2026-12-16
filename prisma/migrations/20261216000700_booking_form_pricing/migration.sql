-- Tambah Booking matches the provider form (OBSERVED 2026-12-16): Asal Pickup
-- is a kecamatan dropdown, and the form has Pricing Type, Marketing,
-- LT (Hari), Asuransi, Biaya Lain/Packing/Pickup, Discount(%) and PPN(%).
-- Impact: additive only. New nullable columns (insured defaults to false),
-- two foreign keys and two indexes on bookings; existing rows keep their
-- values and pickup_origin stays as the readable name.
-- Rollback: drop the two foreign keys, the two indexes and the ten columns.

ALTER TABLE "bookings"
  ADD COLUMN "pickup_district_id" INTEGER,
  ADD COLUMN "pricing_type" VARCHAR(10),
  ADD COLUMN "marketing_person_id" INTEGER,
  ADD COLUMN "lead_time" VARCHAR(50),
  ADD COLUMN "insured" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "other_fee" DECIMAL(15,2),
  ADD COLUMN "packing_fee" DECIMAL(15,2),
  ADD COLUMN "pickup_fee" DECIMAL(15,2),
  ADD COLUMN "discount_percent" DECIMAL(5,2),
  ADD COLUMN "ppn_percent" DECIMAL(5,2);

CREATE INDEX "bookings_pickup_district_id_idx" ON "bookings"("pickup_district_id");
CREATE INDEX "bookings_marketing_person_id_idx" ON "bookings"("marketing_person_id");

ALTER TABLE "bookings" ADD CONSTRAINT "bookings_pickup_district_id_fkey" FOREIGN KEY ("pickup_district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_marketing_person_id_fkey" FOREIGN KEY ("marketing_person_id") REFERENCES "marketing_people"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
