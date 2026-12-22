-- Removes the synthetic load-test data written by scripts/load-test/seed.sql and the
-- AWBs created by the load test itself (DO number LOADTEST-CREATE).
-- LOCAL development database only:
--   psql "postgresql://postgres@127.0.0.1:5432/logistik_web" -f scripts/load-test/clean.sql
-- Needs a role that may ALTER the finance tables (the local postgres user).
-- Foreign keys are RESTRICT, so if anything else now points at load-test rows
-- (an invoice, a journal line, ...) the script stops and changes nothing.
\set ON_ERROR_STOP on
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'logistik_web' THEN
    RAISE EXCEPTION 'clean.sql only runs on the local logistik_web database, not %', current_database();
  END IF;
END $$;

CREATE TEMP TABLE lt_branch AS SELECT id FROM branches WHERE code LIKE 'LT%';
CREATE TEMP TABLE lt_tx AS
SELECT id FROM transactions
WHERE awb_no LIKE 'LT%' OR do_no = 'LOADTEST-CREATE'
   OR origin_branch_id IN (SELECT id FROM lt_branch);
CREATE TEMP TABLE lt_manifest AS SELECT id FROM manifests WHERE manifest_no LIKE 'LTM-%';
CREATE INDEX ON lt_tx (id);
CREATE INDEX ON lt_manifest (id);
ANALYZE lt_tx;
ANALYZE lt_manifest;

-- Invoices and receipts refuse deletes by design; lift that only inside this
-- transaction, only for the load-test invoices, and put it back before COMMIT.
ALTER TABLE fin_receipts DISABLE TRIGGER fin_receipt_no_delete;
ALTER TABLE fin_invoices DISABLE TRIGGER fin_invoice_no_delete;
DELETE FROM fin_receipts WHERE "invoiceId" IN (SELECT id FROM fin_invoices WHERE number LIKE 'LTI-%');
DELETE FROM fin_invoices WHERE number LIKE 'LTI-%';
ALTER TABLE fin_receipts ENABLE TRIGGER fin_receipt_no_delete;
ALTER TABLE fin_invoices ENABLE TRIGGER fin_invoice_no_delete;
DELETE FROM manifest_scans s USING lt_tx t WHERE s.transaction_id = t.id;
DELETE FROM manifest_scans s USING lt_manifest m WHERE s.manifest_id = m.id;
DELETE FROM manifest_items i USING lt_tx t WHERE i.transaction_id = t.id;
DELETE FROM manifest_items i USING lt_manifest m WHERE i.manifest_id = m.id;
DELETE FROM manifest_status_history h USING lt_manifest m WHERE h.manifest_id = m.id;
DELETE FROM manifests x USING lt_manifest m WHERE x.id = m.id;
DELETE FROM delivery_proofs p USING lt_tx t WHERE p.transaction_id = t.id;
DELETE FROM transaction_status_history h USING lt_tx t WHERE h.transaction_id = t.id;
DELETE FROM transactions x USING lt_tx t WHERE x.id = t.id;
DELETE FROM bookings WHERE booking_no LIKE 'LTB%';
DELETE FROM customers WHERE name LIKE 'LT CUSTOMER %';
DELETE FROM user_allowed_branches WHERE branch_id IN (SELECT id FROM lt_branch);
DELETE FROM branches WHERE id IN (SELECT id FROM lt_branch);
COMMIT;
VACUUM ANALYZE;
