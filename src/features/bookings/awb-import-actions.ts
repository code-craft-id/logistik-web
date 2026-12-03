"use server";
import { revalidatePath } from "next/cache";
import { IdentityError } from "@/features/identity/server/access";
import { identityAction } from "@/features/identity/server/action";
import { currentIdentity } from "@/features/identity/server/context";
import {
  AWB_IMPORT_MAX_BYTES,
  type AwbImportIssue,
  importAwbs,
} from "./server/awb-import";

export type AwbImportResponse = {
  ok: boolean;
  message: string;
  issues: AwbImportIssue[];
};

export async function importAwbsAction(
  form: FormData,
): Promise<AwbImportResponse> {
  try {
    const result = await identityAction(async () => {
      const current = await currentIdentity();
      if (!current) throw new IdentityError("UNAUTHENTICATED", 401);
      const file = form.get("file");
      if (
        !(file instanceof File) ||
        !/\.xlsx?$/i.test(file.name) ||
        !file.size ||
        file.size > AWB_IMPORT_MAX_BYTES
      )
        throw new IdentityError(
          "INVALID_IMPORT",
          400,
          "Pilih file .xlsx atau .xls maksimal 2 MB.",
        );
      return importAwbs(
        current.actor,
        new Uint8Array(await file.arrayBuffer()),
      );
    });
    if (result.issues.length) {
      return {
        ok: false,
        message: `Import dibatalkan: ${result.issues.length} kesalahan. Belum ada AWB yang disimpan. Perbaiki baris di bawah, lalu unggah ulang.`,
        issues: result.issues,
      };
    }
    revalidatePath("/transactions");
    return {
      ok: result.failed.length === 0,
      message: `${result.created} AWB dibuat.${
        result.failed.length ? ` Gagal: ${result.failed.join(", ")}.` : ""
      }`,
      issues: [],
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof IdentityError
          ? error.message
          : "Import tidak dapat diproses.",
      issues: [],
    };
  }
}
