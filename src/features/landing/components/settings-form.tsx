"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { type LandingFormState, saveLandingSettingsAction } from "../actions";
import type { LandingSettings } from "../content";
import { Field, FormMessage } from "./fields";

const initial: LandingFormState = { ok: null, message: "" };

export function LandingSettingsForm({ values }: { values: LandingSettings }) {
  const [state, action, pending] = useActionState(
    saveLandingSettingsAction,
    initial,
  );
  const errors = state.ok === false ? (state.errors ?? {}) : {};
  const field = (
    name: keyof LandingSettings,
    label: string,
    extra: Partial<Parameters<typeof Field>[0]> = {},
  ) => (
    <Field
      id={`setting-${name}`}
      name={name}
      label={label}
      defaultValue={values[name]}
      error={errors[name]}
      {...extra}
    />
  );
  return (
    <form action={action} className="space-y-8">
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 text-base font-semibold">Bagian atas</legend>
        {field("heroTitle", "Judul utama", { maxLength: 160 })}
        {field("heroSubtitle", "Kalimat di bawah judul", {
          multiline: true,
          maxLength: 400,
        })}
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 text-base font-semibold">Judul bagian</legend>
        {field("servicesTitle", "Judul bagian layanan", { maxLength: 160 })}
        {field("stepsTitle", "Judul bagian cara kirim", { maxLength: 160 })}
        {field("stepsDescription", "Penjelasan bagian cara kirim", {
          multiline: true,
          maxLength: 600,
          className: "md:col-span-2",
        })}
        {field("contactTitle", "Judul bagian kontak", { maxLength: 160 })}
        {field("contactDescription", "Penjelasan bagian kontak", {
          multiline: true,
          maxLength: 400,
        })}
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 text-base font-semibold">Kontak</legend>
        {field("whatsappNumber", "Nomor WhatsApp", {
          hint: "Dengan kode negara tanpa tanda +, contoh 628131600668.",
          maxLength: 20,
        })}
        {field("phone", "Nomor telepon (tampil di footer)", { maxLength: 30 })}
        {field("email", "Email", { type: "email", maxLength: 160 })}
        {field("address", "Alamat", { multiline: true, maxLength: 300 })}
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="mb-2 text-base font-semibold">Tautan</legend>
        {field("rateUrl", "Halaman cek tarif", { type: "url", maxLength: 300 })}
        {field("productUrl", "Halaman rincian layanan", {
          type: "url",
          maxLength: 300,
        })}
        {field("trackingUrl", "Halaman tracking AWB", {
          type: "url",
          maxLength: 300,
        })}
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 text-base font-semibold">Footer</legend>
        {field("companyName", "Nama perusahaan", { maxLength: 160 })}
        {field("tagline", "Slogan", { maxLength: 160 })}
        {field("footerNote", "Catatan kaki", {
          maxLength: 300,
          className: "md:col-span-2",
        })}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan teks dan kontak"}
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
