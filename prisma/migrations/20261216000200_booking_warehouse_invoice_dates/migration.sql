-- Booking and invoice fields seen in the provider app (OBSERVED 2026-12-16,
-- logistik-web-audit/banding-web-asli.md):
-- * bookings.pickup_origin ("Asal Pickup") and bookings.awb_return
--   ("AWB Kembali? (Y/N)") on Tambah Booking.
-- * bookings.received_at / received_by_id for status RECEIVE AT WAREHOUSE
--   (goods received at the origin branch warehouse).
-- * fin_invoices."reminderDate" ("Tgl. Pengingat") and "closeDate"
--   ("Tgl. Tutup") on the invoice list. Administrative dates only; they are
--   not part of the issued snapshot, so the immutability trigger allows them.
-- Impact: new nullable columns, awb_return defaults to false (N) for
-- existing bookings. No existing value changes.
-- Rollback: forward-fix (drop the new columns and the foreign key).

-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "pickup_origin" VARCHAR(150),
ADD COLUMN     "awb_return" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "received_at" TIMESTAMP(3),
ADD COLUMN     "received_by_id" INTEGER;

-- AlterTable
ALTER TABLE "fin_invoices" ADD COLUMN     "reminderDate" DATE,
ADD COLUMN     "closeDate" DATE;

-- CreateIndex
CREATE INDEX "bookings_received_by_id_idx" ON "bookings"("received_by_id");

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_received_by_id_fkey" FOREIGN KEY ("received_by_id") REFERENCES "auth_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
