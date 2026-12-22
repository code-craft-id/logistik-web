import "server-only";

import type { AccessActor } from "@/features/identity/permissions";
import {
  assertPermission,
  IdentityError,
} from "@/features/identity/server/access";
import { destroyImage, uploadWebp } from "@/lib/cloudinary";
import type { PrismaClient } from "@/lib/db/generated/client";
import { TICKET_MAX_PICTURES, ticketAttachmentInput } from "../contracts";

type Upload = (file: File) => Promise<{ url: string; publicId: string }>;

/**
 * Add Ticket "Upload File" (one image) and "Picture" (up to five images, each
 * with a Detail note), as on the provider. Only the ticket's creator adds
 * them, right after saving the ticket. The upload and the cleanup are
 * injectable so tests run without Cloudinary.
 */
export function createTicketAttachments(
  db: PrismaClient,
  upload: Upload = (file) => uploadWebp(file, "lms/ticket"),
  destroy: (publicId: string) => Promise<unknown> = destroyImage,
) {
  return {
    async add(actor: AccessActor | null, input: unknown, file: File) {
      if (!actor) throw new IdentityError("UNAUTHENTICATED", 401);
      assertPermission(actor, "create", "ticket");
      const data = ticketAttachmentInput.parse(input);
      const ticket = await db.ticket.findFirst({
        where: { id: data.ticketId, deletedAt: null, createdById: actor.id },
        select: { id: true },
      });
      if (!ticket) throw new IdentityError("NOT_FOUND", 404);
      const used = await db.ticketAttachment.count({
        where: { ticketId: ticket.id, kind: data.kind, deletedAt: null },
      });
      const limit = data.kind === "FILE" ? 1 : TICKET_MAX_PICTURES;
      if (used >= limit)
        throw new IdentityError(
          "CONFLICT",
          409,
          data.kind === "FILE"
            ? "Upload File hanya satu per tiket."
            : `Picture maksimal ${TICKET_MAX_PICTURES} per tiket.`,
        );
      const uploaded = await upload(file);
      try {
        return await db.ticketAttachment.create({
          data: {
            ticketId: ticket.id,
            kind: data.kind,
            url: uploaded.url,
            publicId: uploaded.publicId,
            fileName: (file.name || "gambar").slice(0, 200),
            detail: data.kind === "PICTURE" ? data.detail : null,
            createdById: actor.id,
          },
          select: { id: true },
        });
      } catch (error) {
        await destroy(uploaded.publicId);
        throw error;
      }
    },
  };
}
