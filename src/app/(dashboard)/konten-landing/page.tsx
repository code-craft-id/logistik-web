import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeading } from "@/components/patterns/page-heading";
import { currentIdentity } from "@/features/identity/server/context";
import {
  DeleteLandingServiceButton,
  LandingServiceForm,
} from "@/features/landing/components/service-forms";
import { LandingSettingsForm } from "@/features/landing/components/settings-form";
import {
  DeleteLandingStepButton,
  LandingStepForm,
} from "@/features/landing/components/step-forms";
import { fallbackLandingContent } from "@/features/landing/content";
import { getLandingAdminData } from "@/features/landing/server/queries";
import { canManageLanding } from "@/features/landing/server/service";

export const metadata: Metadata = { title: "Konten landing" };

export const instant = false;

const card = "space-y-6 rounded-md border bg-background p-4 sm:p-6";

export default async function Page() {
  const current = await currentIdentity();
  if (!current) redirect("/login");
  // Hidden page: not in any menu, and "not found" for non-administrators.
  if (!canManageLanding(current.actor)) notFound();
  const { settings, services, steps } = await getLandingAdminData();
  const values = settings ?? fallbackLandingContent.settings;

  return (
    <div className="space-y-6">
      <div className={card}>
        <PageHeading
          title="Konten landing"
          description="Teks, kontak, layanan dan langkah pengiriman di halaman publik. Perubahan tampil di landing begitu disimpan."
        />
        <p className="text-sm">
          <Link href="/landing" className="underline underline-offset-4">
            Buka halaman landing
          </Link>
        </p>
        {!settings && (
          <p className="text-sm text-destructive">
            Data landing belum ada di database. Jalankan migrasi terbaru, atau
            simpan form di bawah untuk membuatnya.
          </p>
        )}
      </div>

      <section className={card} aria-labelledby="landing-settings">
        <h2 id="landing-settings" className="text-lg font-semibold">
          Teks dan kontak
        </h2>
        <LandingSettingsForm values={values} />
      </section>

      <section className={card} aria-labelledby="landing-services">
        <h2 id="landing-services" className="text-lg font-semibold">
          Layanan ({services.length})
        </h2>
        <ul className="divide-y border-y">
          {services.map((service) => (
            <li key={service.id} className="space-y-4 py-6">
              <p className="font-medium">
                {service.name}
                {!service.isActive && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    disembunyikan
                  </span>
                )}
              </p>
              <LandingServiceForm row={service} />
              <DeleteLandingServiceButton id={service.id} name={service.name} />
            </li>
          ))}
        </ul>
        <div className="space-y-4">
          <h3 className="font-medium">Tambah layanan</h3>
          <LandingServiceForm />
        </div>
      </section>

      <section className={card} aria-labelledby="landing-steps">
        <h2 id="landing-steps" className="text-lg font-semibold">
          Langkah pengiriman ({steps.length})
        </h2>
        <ul className="divide-y border-y">
          {steps.map((step) => (
            <li key={step.id} className="space-y-4 py-6">
              <p className="font-medium">
                {step.title}
                {!step.isActive && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    disembunyikan
                  </span>
                )}
              </p>
              <LandingStepForm row={step} />
              <DeleteLandingStepButton id={step.id} title={step.title} />
            </li>
          ))}
        </ul>
        <div className="space-y-4">
          <h3 className="font-medium">Tambah langkah</h3>
          <LandingStepForm />
        </div>
      </section>
    </div>
  );
}
