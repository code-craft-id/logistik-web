-- Debit Saldo control (audit 2026-12-22): a top up is now a request with a
-- transfer proof that a second user approves; approval posts the journal and
-- adds the balance. Additive: one new table. Existing balances and history are
-- not changed. Rollback: drop agent_deposit_requests.

-- CreateTable
CREATE TABLE "agent_deposit_requests" (
    "id" SERIAL NOT NULL,
    "agent_id" INTEGER NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "reference" VARCHAR(100) NOT NULL,
    "proof_url" TEXT NOT NULL,
    "proof_public_id" TEXT NOT NULL,
    "note" VARCHAR(255),
    "status" VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    "requested_by_id" INTEGER NOT NULL,
    "decided_by_id" INTEGER,
    "decided_at" TIMESTAMP(3),
    "decision_note" VARCHAR(255),
    "journal_id" INTEGER,
    "movement_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_deposit_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "agent_deposit_requests_amount_check" CHECK ("amount" > 0),
    CONSTRAINT "agent_deposit_requests_status_check" CHECK ("status" IN ('PENDING', 'APPROVED', 'REJECTED')),
    CONSTRAINT "agent_deposit_requests_second_user_check" CHECK ("decided_by_id" IS DISTINCT FROM "requested_by_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agent_deposit_requests_journal_id_key" ON "agent_deposit_requests"("journal_id");

-- CreateIndex
CREATE UNIQUE INDEX "agent_deposit_requests_movement_id_key" ON "agent_deposit_requests"("movement_id");

-- CreateIndex
CREATE INDEX "agent_deposit_requests_agent_id_idx" ON "agent_deposit_requests"("agent_id");

-- CreateIndex
CREATE INDEX "agent_deposit_requests_status_created_at_idx" ON "agent_deposit_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "agent_deposit_requests_requested_by_id_idx" ON "agent_deposit_requests"("requested_by_id");

-- CreateIndex
CREATE INDEX "agent_deposit_requests_decided_by_id_idx" ON "agent_deposit_requests"("decided_by_id");

-- AddForeignKey
ALTER TABLE "agent_deposit_requests" ADD CONSTRAINT "agent_deposit_requests_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "agents"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "agent_deposit_requests" ADD CONSTRAINT "agent_deposit_requests_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "auth_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "agent_deposit_requests" ADD CONSTRAINT "agent_deposit_requests_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "auth_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "agent_deposit_requests" ADD CONSTRAINT "agent_deposit_requests_journal_id_fkey" FOREIGN KEY ("journal_id") REFERENCES "fin_journals"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "agent_deposit_requests" ADD CONSTRAINT "agent_deposit_requests_movement_id_fkey" FOREIGN KEY ("movement_id") REFERENCES "agent_deposit_movements"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
