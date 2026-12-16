"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  deleteLandingServiceAction,
  type LandingFormState,
  saveLandingServiceAction,
} from "../actions";
import { type LandingIcon, landingIconLabels, landingIcons } from "../content";
import { Field, FormMessage } from "./fields";

const initial: LandingFormState = { ok: null, message: "" };

export type ServiceRow = {
  id: number;
  name: string;
  slug: string;
  summary: string;
  details: string[];
  icon: string;
  sortOrder: number;
  isActive: boolean;
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** One form for adding (no row) or editing a service. */
export function LandingServiceForm({ row }: { row?: ServiceRow }) {
  const [state, action, pending] = useActionState(
    saveLandingServiceAction,
    initial,
  );
  const errors = state.ok === false ? (state.errors ?? {}) : {};
  const key = row ? `service-${row.id}` : "service-new";
  return (
    <form action={action} className="space-y-4">
      {row && <input type="hidden" name="id" value={row.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          id={`${key}-name`}
          name="name"
          label="Nama layanan"
          defaultValue={row?.name}
          error={errors.name}
          maxLength={80}
        />
        <Field
          id={`${key}-slug`}
          name="slug"
          label="Anchor"
          defaultValue={row?.slug}
          error={errors.slug}
          hint="Dipakai di alamat, contoh /landing#trucking."
          maxLength={80}
        />
        <Field
          id={`${key}-summary`}
          name="summary"
          label="Ringkasan"
          defaultValue={row?.summary}
          error={errors.summary}
          multiline
          maxLength={300}
        />
        <Field
          id={`${key}-details`}
          name="details"
          label="Rincian"
          defaultValue={row?.details.join("\n")}
          error={errors.details}
          hint="Satu poin per baris, paling banyak 8."
          multiline
          required={false}
        />
        <div className="space-y-2">
          <Label htmlFor={`${key}-icon`}>Ikon</Label>
          <select
            id={`${key}-icon`}
            name="icon"
            defaultValue={row?.icon ?? "package"}
            className={selectClass}
          >
            {landingIcons.map((icon: LandingIcon) => (
              <option key={icon} value={icon}>
                {landingIconLabels[icon]}
              </option>
            ))}
          </select>
          {errors.icon && (
            <p className="text-sm text-destructive">{errors.icon}</p>
          )}
        </div>
        <Field
          id={`${key}-sortOrder`}
          name="sortOrder"
          label="Urutan"
          type="number"
          defaultValue={row?.sortOrder ?? 0}
          error={errors.sortOrder}
          hint="Angka kecil tampil lebih dulu."
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={row?.isActive ?? true}
          className="size-4"
        />
        Tampilkan di landing
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : row ? "Simpan layanan" : "Tambah layanan"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function DeleteLandingServiceButton({
  id,
  name,
}: {
  id: number;
  name: string;
}) {
  const [state, action, pending] = useActionState(
    deleteLandingServiceAction,
    initial,
  );
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`Hapus layanan "${name}" dari landing?`))
          event.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? "Menghapus..." : "Hapus layanan"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
