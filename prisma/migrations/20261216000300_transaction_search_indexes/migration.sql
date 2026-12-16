-- Faster Status Pengantaran (and other AWB lists) on large transaction tables.
-- * pg_trgm GIN indexes let partial-text search (ILIKE '%..%') on AWB no,
--   DO no, sender and receiver use an index instead of reading every row.
-- * (branch, transaction_date) indexes serve branch-scoped lists filtered by
--   a date range and sorted newest first.
-- Requires: CREATE EXTENSION privilege for pg_trgm (a trusted extension since
-- PostgreSQL 13, so the database owner can create it; Neon allows it).
-- Impact: indexes only, no data change. Building them locks writes to
-- transactions for a short time (seconds per 100k rows); run during a quiet
-- period on large databases.
-- Rollback: forward-fix (DROP INDEX the six indexes below).

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateIndex
CREATE INDEX "transactions_origin_branch_id_transaction_date_idx" ON "transactions"("origin_branch_id", "transaction_date");

-- CreateIndex
CREATE INDEX "transactions_destination_branch_id_transaction_date_idx" ON "transactions"("destination_branch_id", "transaction_date");

-- CreateIndex
CREATE INDEX "transactions_awb_no_trgm_idx" ON "transactions" USING GIN ("awb_no" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "transactions_do_no_trgm_idx" ON "transactions" USING GIN ("do_no" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "transactions_sender_name_trgm_idx" ON "transactions" USING GIN ("sender_name" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "transactions_receiver_name_trgm_idx" ON "transactions" USING GIN ("receiver_name" gin_trgm_ops);
