-- Tambah Vendor matches the provider form (OBSERVED 2026-12-16): its
-- Accounting tab has Debit Account, Credit Account (Hutang), Credit Account
-- (Pendapatan), Bagi Hasil (%) (default 100) and Komisi (%) (default 0).
-- The accounts point at the live chart of accounts (fin_accounts), because the
-- draft vendor_accounting table points at the unused draft accounts table.
-- Impact: additive only. Three nullable foreign keys and two percent columns
-- with the provider defaults on vendors; existing rows get 100 and 0.
-- Rollback: drop the three foreign keys, the three indexes and the five columns.

ALTER TABLE "vendors"
  ADD COLUMN "debit_fin_account_id" INTEGER,
  ADD COLUMN "payable_fin_account_id" INTEGER,
  ADD COLUMN "revenue_fin_account_id" INTEGER,
  ADD COLUMN "revenue_share_percent" DECIMAL(5,2) NOT NULL DEFAULT 100,
  ADD COLUMN "commission_percent" DECIMAL(5,2) NOT NULL DEFAULT 0;

CREATE INDEX "vendors_debit_fin_account_id_idx" ON "vendors"("debit_fin_account_id");
CREATE INDEX "vendors_payable_fin_account_id_idx" ON "vendors"("payable_fin_account_id");
CREATE INDEX "vendors_revenue_fin_account_id_idx" ON "vendors"("revenue_fin_account_id");

ALTER TABLE "vendors" ADD CONSTRAINT "vendors_debit_fin_account_id_fkey" FOREIGN KEY ("debit_fin_account_id") REFERENCES "fin_accounts"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_payable_fin_account_id_fkey" FOREIGN KEY ("payable_fin_account_id") REFERENCES "fin_accounts"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_revenue_fin_account_id_fkey" FOREIGN KEY ("revenue_fin_account_id") REFERENCES "fin_accounts"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
