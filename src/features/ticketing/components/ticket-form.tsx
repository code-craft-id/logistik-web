"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ComboSelect } from "@/components/ui/combo-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { businessDateString } from "@/lib/date/business-date";
import { imageToWebp } from "@/lib/image-to-webp";
import { addTicketAttachmentAction, createTicket } from "../actions";
import { TICKET_MAX_PICTURES } from "../contracts";

const IMAGE_TYPES = "image/webp,image/jpeg,image/png";

/** Sends one image of a saved ticket; returns an error text or null. */
async function sendImage(
  ticketId: number,
  kind: "FILE" | "PICTURE",
  file: File,
  detail: string,
) {
  try {
    const webp = await imageToWebp(file);
    const form = new FormData();
    form.set("ticketId", String(ticketId));
    form.set("kind", kind);
    form.set("detail", detail);
    form.set("file", webp, file.name);
    const result = await addTicketAttachmentAction(form);
    return result.ok ? null : `${file.name}: ${result.message}`;
  } catch {
    return `${file.name}: gambar tidak dapat diproses.`;
  }
}

export function TicketForm({
  branches,
  idempotencyKey,
  canView = true,
}: {
  branches: { id: number; name: string }[];
  idempotencyKey: string;
  canView?: boolean;
}) {
  const router = useRouter();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState<number | null>(null);
  // Provider: "Picture (ex: 1)" then Detail opens one picture box per count.
  const [pictureCount, setPictureCount] = useState("");
  const [pictureRows, setPictureRows] = useState(0);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || savedId !== null) return;
    const data = new FormData(event.currentTarget);
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const result = await createTicket({
        branchId: data.get("branchId"),
        subject: data.get("subject"),
        menuName: data.get("menuName"),
        relatedPageUrl: data.get("relatedPageUrl"),
        remarks: data.get("remarks"),
        priority: data.get("priority"),
        idempotencyKey,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSavedId(result.id);
      const uploads: [kind: "FILE" | "PICTURE", file: File, detail: string][] =
        [];
      const upload = data.get("uploadFile");
      if (upload instanceof File && upload.size)
        uploads.push(["FILE", upload, ""]);
      for (let i = 0; i < pictureRows; i++) {
        const picture = data.get(`picture-${i}`);
        if (picture instanceof File && picture.size)
          uploads.push([
            "PICTURE",
            picture,
            String(data.get(`pictureDetail-${i}`) ?? ""),
          ]);
      }
      const failed: string[] = [];
      for (const [kind, file, detail] of uploads) {
        const problem = await sendImage(result.id, kind, file, detail);
        if (problem) failed.push(problem);
      }
      if (failed.length) {
        setError(
          `Tiket tersimpan, tetapi ${failed.length} gambar belum terunggah. ${failed.join(" ")}`,
        );
        return;
      }
      if (canView) {
        router.push(`/ticketting/${result.id}`);
        router.refresh();
      }
    } catch {
      setError(
        "Tiket belum dapat dikonfirmasi. Coba kembali dengan isi yang sama.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} className="min-w-0 space-y-5" aria-busy={pending}>
      <div className="grid items-start gap-4 sm:grid-cols-2 [&>div]:min-w-0">
        <div className="space-y-2">
          <Label htmlFor="ticket-branch">Cabang pemilik</Label>
          <ComboSelect
            id="ticket-branch"
            name="branchId"
            required
            defaultValue=""
            className="min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
          >
            <option value="" disabled>
              Pilih cabang
            </option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name} (ID {branch.id})
              </option>
            ))}
          </ComboSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-date">Date</Label>
          {/* As on the provider: today's date, filled in and not editable. */}
          <Input
            id="ticket-date"
            type="date"
            readOnly
            defaultValue={businessDateString()}
            suppressHydrationWarning
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-priority">Priority</Label>
          <ComboSelect
            id="ticket-priority"
            name="priority"
            required
            defaultValue=""
            className="min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
          >
            <option value="" disabled>
              Pilih Priority....
            </option>
            {["Low", "Normal", "High"].map((priority) => (
              <option key={priority}>{priority}</option>
            ))}
          </ComboSelect>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="ticket-subject">Subject</Label>
          <Input
            id="ticket-subject"
            name="subject"
            required
            maxLength={200}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-menu">Nama Menu</Label>
          <Input
            id="ticket-menu"
            name="menuName"
            required
            maxLength={200}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-url">URL</Label>
          <Input
            id="ticket-url"
            name="relatedPageUrl"
            required
            maxLength={2048}
            aria-describedby="ticket-url-help"
            className="min-h-11"
          />
          <p id="ticket-url-help" className="text-xs text-muted-foreground">
            Gunakan http(s) tanpa kredensial atau /path. URL disimpan sebagai
            teks.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-upload">Upload File</Label>
          <Input
            id="ticket-upload"
            name="uploadFile"
            type="file"
            accept={IMAGE_TYPES}
            aria-describedby="ticket-upload-help"
            className="min-h-11"
          />
          <p id="ticket-upload-help" className="text-xs text-muted-foreground">
            Gambar JPG, PNG atau WebP; dikompres otomatis.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ticket-picture">Picture</Label>
          <div className="flex gap-2">
            <Input
              id="ticket-picture"
              type="number"
              min="0"
              max={TICKET_MAX_PICTURES}
              step="1"
              placeholder="ex: 1"
              value={pictureCount}
              onChange={(event) => setPictureCount(event.target.value)}
              className="min-h-11 w-28"
            />
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() =>
                setPictureRows(
                  Math.min(
                    TICKET_MAX_PICTURES,
                    Math.max(0, Math.trunc(Number(pictureCount)) || 0),
                  ),
                )
              }
            >
              Detail
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Isi jumlah gambar (maksimal {TICKET_MAX_PICTURES}), lalu tekan
            Detail.
          </p>
        </div>
        {pictureRows > 0 && (
          <fieldset className="space-y-3 rounded-md border p-3 sm:col-span-2">
            <legend className="px-1 text-sm font-medium">Detail Picture</legend>
            {Array.from({ length: pictureRows }, (_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: one box per picture count
                key={i}
                className="grid gap-2 sm:grid-cols-2 [&>*]:min-w-0"
              >
                <Input
                  name={`picture-${i}`}
                  type="file"
                  accept={IMAGE_TYPES}
                  aria-label={`Picture ${i + 1}`}
                  className="min-h-11"
                />
                <Input
                  name={`pictureDetail-${i}`}
                  maxLength={500}
                  placeholder={`Detail picture ${i + 1}`}
                  aria-label={`Detail picture ${i + 1}`}
                  className="min-h-11"
                />
              </div>
            ))}
          </fieldset>
        )}
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="ticket-remarks">Remarks (tidak wajib)</Label>
          <Textarea
            id="ticket-remarks"
            name="remarks"
            maxLength={5000}
            rows={5}
          />
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-destructive p-3 text-sm text-destructive [overflow-wrap:anywhere]"
        >
          {error}
        </p>
      )}
      {savedId !== null && (
        <output className="block rounded-md border bg-muted p-3 text-sm">
          Tiket tersimpan. ID internal: {savedId}.
        </output>
      )}
      {!branches.length && (
        <output className="block text-sm text-muted-foreground">
          Tidak ada cabang aktif yang tersedia. Hubungi administrator.
        </output>
      )}
      <div className="flex flex-wrap gap-3 border-t pt-4">
        <Button
          type="submit"
          className="min-h-11"
          disabled={pending || !branches.length || savedId !== null}
        >
          {pending ? "Menyimpan…" : "Simpan tiket"}
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <Link href={canView ? "/ticketting" : "/dashboard"}>Kembali</Link>
        </Button>
      </div>
    </form>
  );
}
