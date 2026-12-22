-- Tambah Customer matches the provider form (OBSERVED 2026-12-16): Data
-- Customer has Status ON/OFF, and the Data Account tab has Akun (customer
-- account code, auto CUSTnnnn), Debit Account, Credit Account and Max Debt.
-- Debit and Credit Account point at the live chart of accounts
-- (fin_accounts), because the draft customer_accounting table points at the
-- unused draft accounts table.
-- Impact: additive only. status defaults to ACTIVE, so every existing
-- customer stays selectable; the other four columns are nullable. Adds two
-- foreign keys and three indexes on customers.
-- Rollback: drop the two foreign keys, the three indexes and the five columns.

ALTER TABLE "customers"
  ADD COLUMN "status" "record_status" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "account_code" VARCHAR(30),
  ADD COLUMN "max_debt" DECIMAL(18,2),
  ADD COLUMN "debit_fin_account_id" INTEGER,
  ADD COLUMN "credit_fin_account_id" INTEGER;

CREATE INDEX "customers_status_idx" ON "customers"("status");
CREATE INDEX "customers_debit_fin_account_id_idx" ON "customers"("debit_fin_account_id");
CREATE INDEX "customers_credit_fin_account_id_idx" ON "customers"("credit_fin_account_id");

ALTER TABLE "customers" ADD CONSTRAINT "customers_debit_fin_account_id_fkey" FOREIGN KEY ("debit_fin_account_id") REFERENCES "fin_accounts"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "customers" ADD CONSTRAINT "customers_credit_fin_account_id_fkey" FOREIGN KEY ("credit_fin_account_id") REFERENCES "fin_accounts"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
