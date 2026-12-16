"use server";

import { revalidatePath, updateTag } from "next/cache";
import { currentIdentity } from "@/features/identity/server/context";
import { prisma } from "@/lib/db";
import { LANDING_CACHE_TAG } from "./server/queries";
import {
  createLandingContentService,
  type LandingResult,
} from "./server/service";

const service = createLandingContentService(prisma);

export type LandingFormState = LandingResult | { ok: null; message: "" };

const signedOut: LandingResult = {
  ok: false,
  message: "Silakan masuk kembali.",
};

async function run(
  work: (
    actor: NonNullable<Awaited<ReturnType<typeof currentIdentity>>>["actor"],
  ) => Promise<LandingResult>,
): Promise<LandingResult> {
  const current = await currentIdentity();
  if (!current) return signedOut;
  const result = await work(current.actor);
  if (result.ok) {
    updateTag(LANDING_CACHE_TAG);
    revalidatePath("/konten-landing");
  }
  return result;
}

export async function saveLandingSettingsAction(
  _: LandingFormState,
  form: FormData,
): Promise<LandingResult> {
  return run((actor) =>
    service.saveLandingSettings(actor, Object.fromEntries(form)),
  );
}

/** Creates when the form has no id, otherwise updates that service. */
export async function saveLandingServiceAction(
  _: LandingFormState,
  form: FormData,
): Promise<LandingResult> {
  const { id, ...input } = Object.fromEntries(form);
  return run((actor) =>
    id
      ? service.updateLandingService(actor, id, input)
      : service.createLandingService(actor, input),
  );
}

export async function deleteLandingServiceAction(
  _: LandingFormState,
  form: FormData,
): Promise<LandingResult> {
  return run((actor) => service.deleteLandingService(actor, form.get("id")));
}

export async function saveLandingStepAction(
  _: LandingFormState,
  form: FormData,
): Promise<LandingResult> {
  const { id, ...input } = Object.fromEntries(form);
  return run((actor) =>
    id
      ? service.updateLandingStep(actor, id, input)
      : service.createLandingStep(actor, input),
  );
}

export async function deleteLandingStepAction(
  _: LandingFormState,
  form: FormData,
): Promise<LandingResult> {
  return run((actor) => service.deleteLandingStep(actor, form.get("id")));
}
