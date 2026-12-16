"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  deleteLandingStepAction,
  type LandingFormState,
  saveLandingStepAction,
} from "../actions";
import { Field, FormMessage } from "./fields";

const initial: LandingFormState = { ok: null, message: "" };

export type StepRow = {
  id: number;
  title: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
};

/** One form for adding (no row) or editing a shipping step. */
export function LandingStepForm({ row }: { row?: StepRow }) {
  const [state, action, pending] = useActionState(
    saveLandingStepAction,
    initial,
  );
  const errors = state.ok === false ? (state.errors ?? {}) : {};
  const key = row ? `step-${row.id}` : "step-new";
  return (
    <form action={action} className="space-y-4">
      {row && <input type="hidden" name="id" value={row.id} />}
      <div className="grid gap-4 md:grid-cols-[1fr_2fr_8rem]">
        <Field
          id={`${key}-title`}
          name="title"
          label="Judul langkah"
          defaultValue={row?.title}
          error={errors.title}
          maxLength={80}
        />
        <Field
          id={`${key}-description`}
          name="description"
          label="Penjelasan"
          defaultValue={row?.description}
          error={errors.description}
          multiline
          maxLength={300}
        />
        <Field
          id={`${key}-sortOrder`}
          name="sortOrder"
          label="Urutan"
          type="number"
          defaultValue={row?.sortOrder ?? 0}
          error={errors.sortOrder}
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
          {pending ? "Menyimpan..." : row ? "Simpan langkah" : "Tambah langkah"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function DeleteLandingStepButton({
  id,
  title,
}: {
  id: number;
  title: string;
}) {
  const [state, action, pending] = useActionState(
    deleteLandingStepAction,
    initial,
  );
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`Hapus langkah "${title}" dari landing?`))
          event.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending ? "Menghapus..." : "Hapus langkah"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
