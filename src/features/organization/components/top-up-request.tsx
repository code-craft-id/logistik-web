"use client";

import { FormDialog } from "@/components/patterns/form-dialog";
import { MoneyInput } from "@/components/ui/money-input";
import { type ModulResult, requestTopUpAction } from "@/features/modul/actions";
import { imageToWebp } from "@/lib/image-to-webp";

const input = "min-h-11 rounded-md border bg-background px-3";

/** Phone photos are compressed to WebP (max 1 MB) before upload. */
async function send(data: FormData): Promise<ModulResult> {
  const proof = data.get("proof");
  if (proof instanceof File && proof.size)
    try {
      data.set("proof", await imageToWebp(proof), proof.name);
    } catch {
      return {
        ok: false,
        message: "Foto tidak dapat diproses. Pilih JPG, PNG atau WebP.",
      };
    }
  return requestTopUpAction(data);
}

export function TopUpRequestDialog({
  agentId,
  agentName,
}: {
  agentId: number;
  agentName: string;
}) {
  return (
    <FormDialog
      trigger="Debit Saldo"
      title={`Debit Saldo ${agentName}`}
      description="Saldo bertambah setelah disetujui user lain dari bagian keuangan."
      action={send}
      submitLabel="Ajukan"
    >
      <input type="hidden" name="agentId" value={agentId} />
      <div className="grid gap-1 text-sm font-medium">
        <label htmlFor={`deposit-amount-${agentId}`}>Jumlah (Rp)</label>
        <MoneyInput
          id={`deposit-amount-${agentId}`}
          name="amount"
          required
          className={input}
        />
      </div>
      <label className="grid gap-1 text-sm font-medium">
        No. Referensi Bukti Transfer
        <input
          name="reference"
          required
          minLength={3}
          maxLength={100}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Foto Bukti Transfer
        <input
          name="proof"
          type="file"
          required
          accept="image/webp,image/jpeg,image/png"
          className={`${input} py-2`}
        />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Keterangan
        <input name="note" maxLength={255} className={input} />
      </label>
    </FormDialog>
  );
}
