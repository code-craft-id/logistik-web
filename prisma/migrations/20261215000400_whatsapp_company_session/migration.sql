-- D-34 revised 2026-12-15: COMPANY mode uses one company gateway session, not a
-- branch session, so the sender-branch column from 20261215000300 is removed.
-- Impact: the column only held an optional branch choice; no other data changes.
-- Rollback: re-add the nullable column and its foreign key.
ALTER TABLE "companies" DROP CONSTRAINT "companies_whatsapp_sender_branch_id_fkey";
ALTER TABLE "companies" DROP COLUMN "whatsapp_sender_branch_id";
