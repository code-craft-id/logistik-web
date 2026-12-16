-- Sidebar visibility overrides (provider "Page" Tampil Y/N, OBSERVED 2026-12-15).
-- Presentation only: hiding a menu never removes route access or permissions.
-- Impact: new table only; no existing rows change. Rollback: drop the table.
CREATE TABLE "menu_visibilities" (
    "id" SERIAL NOT NULL,
    "menu_key" VARCHAR(200) NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "menu_visibilities_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "menu_visibilities_menu_key_key" ON "menu_visibilities"("menu_key");

-- Default: hide menus the provider sidebar does not show (Tampil=N or absent
-- in the live provider, docs/reference/menu-permission-mapping.md).
-- Administrators can show them again from Sistem Setting > Page.
INSERT INTO "menu_visibilities" ("menu_key", "visible", "updated_at") VALUES
    ('Kantor / Kantor', false, CURRENT_TIMESTAMP),
    ('Kantor / Agen', false, CURRENT_TIMESTAMP),
    ('Modul / Layanan Pelanggan / Transaksi / COD (Cod List, Kas Terima)', false, CURRENT_TIMESTAMP),
    ('Modul / Transaksi Agent', false, CURRENT_TIMESTAMP),
    ('Akunting', false, CURRENT_TIMESTAMP),
    ('Laporan / Laporan Cabang / Report Cod', false, CURRENT_TIMESTAMP),
    ('Laporan / Laporan Agen', false, CURRENT_TIMESTAMP),
    ('Laporan / Laporan Keuangan / Laporan Keuntungan', false, CURRENT_TIMESTAMP),
    ('Laporan / Laporan Keuangan / Umur Piutang per Customer', false, CURRENT_TIMESTAMP);
