-- Provider Add Ticket has "Upload File" and "Picture (ex: 1)" with a Detail
-- button that opens one picture box per count (OBSERVED 2026-12-17).
-- Impact: additive only. New table ticket_attachments (images on Cloudinary,
-- soft delete); existing tickets have no attachments.
-- Rollback: DROP TABLE "ticket_attachments";

CREATE TABLE "ticket_attachments" (
    "id" SERIAL NOT NULL,
    "ticket_id" INTEGER NOT NULL,
    "kind" VARCHAR(10) NOT NULL,
    "url" VARCHAR(1024) NOT NULL,
    "public_id" VARCHAR(255) NOT NULL,
    "file_name" VARCHAR(200) NOT NULL,
    "detail" VARCHAR(500),
    "created_by_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "ticket_attachments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ticket_attachments_kind_check" CHECK ("kind" IN ('FILE', 'PICTURE')),
    CONSTRAINT "ticket_attachments_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT "ticket_attachments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "auth_users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE INDEX "ticket_attachments_ticket_id_id_idx" ON "ticket_attachments"("ticket_id", "id");
