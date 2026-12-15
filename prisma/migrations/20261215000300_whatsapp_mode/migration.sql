-- D-34 revised 2026-12-15: WhatsApp sender mode per company. Existing rows get COMPANY
-- (one number, like the provider); BRANCH keeps the earlier per-branch behaviour.
-- Rollback: drop both columns (no data loss elsewhere).
ALTER TABLE "companies"
  ADD COLUMN "whatsapp_mode" VARCHAR(10) NOT NULL DEFAULT 'COMPANY',
  ADD COLUMN "whatsapp_sender_branch_id" INTEGER;

ALTER TABLE "companies"
  ADD CONSTRAINT "companies_whatsapp_mode_check" CHECK ("whatsapp_mode" IN ('COMPANY', 'BRANCH'));

ALTER TABLE "companies"
  ADD CONSTRAINT "companies_whatsapp_sender_branch_id_fkey" FOREIGN KEY ("whatsapp_sender_branch_id")
  REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
