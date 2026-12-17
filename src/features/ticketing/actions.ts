"use server";
import { revalidatePath } from "next/cache";
import {
  assertPermission,
  IdentityError,
} from "@/features/identity/server/access";
import { identityAction } from "@/features/identity/server/action";
import { currentIdentity } from "@/features/identity/server/context";
import { UploadError } from "@/lib/cloudinary";
import { ticketAttachments, ticketService } from "./server/context";

async function ticketAction(work: () => Promise<{ id: number }>) {
  try {
    const { id } = await identityAction(work);
    revalidatePath("/ticketting");
    revalidatePath(`/ticketting/${id}`);
    return { ok: true as const, message: "Tiket diperbarui." };
  } catch (error) {
    return {
      ok: false as const,
      message:
        error instanceof IdentityError
          ? error.message
          : "Tiket belum tersimpan. Coba kembali.",
    };
  }
}

const formFields = (formData: FormData) =>
  Object.fromEntries(
    [...formData.entries()].filter(([, v]) => typeof v === "string"),
  );

export async function setTicketStatusAction(formData: FormData) {
  return ticketAction(() => ticketService.setStatus(formFields(formData)));
}

export async function sendTicketMessageAction(formData: FormData) {
  return ticketAction(() => ticketService.sendMessage(formFields(formData)));
}

export async function decideTicketAction(formData: FormData) {
  return ticketAction(() => ticketService.decide(formFields(formData)));
}

export async function createTicket(input: unknown) {
  try {
    const ticket = await identityAction(async () => {
      const current = await currentIdentity();
      assertPermission(current?.actor ?? null, "create", "ticket");
      return ticketService.create(input);
    });
    revalidatePath("/ticketting");
    return { ok: true as const, id: ticket.id };
  } catch (error) {
    return {
      ok: false as const,
      message:
        error instanceof IdentityError
          ? error.message
          : "Tiket belum tersimpan. Coba kembali.",
    };
  }
}

/** Upload File / Picture of a ticket just saved (one image per call). */
export async function addTicketAttachmentAction(formData: FormData) {
  try {
    const file = formData.get("file");
    if (!(file instanceof File) || !file.size)
      throw new IdentityError("VALIDATION", 400, "Pilih file gambar.");
    const current = await currentIdentity();
    if (!current) throw new IdentityError("UNAUTHENTICATED", 401);
    await identityAction(() =>
      ticketAttachments.add(
        current.actor,
        {
          ticketId: formData.get("ticketId"),
          kind: formData.get("kind"),
          detail: formData.get("detail"),
        },
        file,
      ),
    );
    const id = String(formData.get("ticketId"));
    revalidatePath(`/ticketting/${id}`);
    return { ok: true as const, message: "Gambar tersimpan." };
  } catch (error) {
    return {
      ok: false as const,
      message:
        error instanceof UploadError || error instanceof IdentityError
          ? error.message
          : "Gambar belum tersimpan. Coba lagi.",
    };
  }
}
