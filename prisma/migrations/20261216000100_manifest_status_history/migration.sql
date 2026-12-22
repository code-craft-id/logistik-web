-- Manifest status flow (Draft -> Loaded -> In Transit -> Arrived ->
-- Delivered/Closed, ALLOWED_MANIFEST_TRANSITIONS in manifest-status.ts).
-- Each change by changeManifestStatus writes one immutable row here with the
-- actor, time, prior and new status, in the same transaction as the update.
-- New table only: existing manifests and rows are untouched (manifests made
-- before this migration have no history rows; their current status stands).
-- Rollback: DROP TABLE "manifest_status_history".

-- CreateTable
CREATE TABLE "manifest_status_history" (
    "id" SERIAL NOT NULL,
    "manifest_id" INTEGER NOT NULL,
    "prior_status" VARCHAR(30),
    "new_status" VARCHAR(30) NOT NULL,
    "actor_id" INTEGER,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "manifest_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "manifest_status_history_manifest_id_idx" ON "manifest_status_history"("manifest_id");

-- CreateIndex
CREATE INDEX "manifest_status_history_changed_at_idx" ON "manifest_status_history"("changed_at");

-- AddForeignKey
ALTER TABLE "manifest_status_history" ADD CONSTRAINT "manifest_status_history_manifest_id_fkey" FOREIGN KEY ("manifest_id") REFERENCES "manifests"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "manifest_status_history" ADD CONSTRAINT "manifest_status_history_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "auth_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
