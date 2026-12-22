import "server-only";
import { currentIdentity } from "@/features/identity/server/context";
import { prisma } from "@/lib/db";
import { createTicketAttachments } from "./attachments";
import { createTicketService } from "./service";

export const ticketService = createTicketService(
  prisma,
  async () => (await currentIdentity())?.actor ?? null,
);

export const ticketAttachments = createTicketAttachments(prisma);
