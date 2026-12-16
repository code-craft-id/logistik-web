import "server-only";
import {
  type AccessActor,
  isAdministrator,
} from "@/features/identity/permissions";
import type { PrismaClient } from "@/lib/db/generated/client";
import {
  fieldErrors,
  serviceSchema,
  settingsSchema,
  stepSchema,
} from "../content";

export type LandingResult =
  | { ok: true; message: string }
  | { ok: false; message: string; errors?: Record<string, string> };

const denied: LandingResult = { ok: false, message: "Akses ditolak." };
const invalid = (errors: Record<string, string>): LandingResult => ({
  ok: false,
  message: "Periksa isian yang ditandai.",
  errors,
});
const missing: LandingResult = {
  ok: false,
  message: "Data tidak ditemukan. Muat ulang halaman.",
};

/** Landing text is public company content: administrators only. */
export function canManageLanding(actor: AccessActor | null) {
  return isAdministrator(actor);
}

function audit(
  db: PrismaClient,
  actorId: number,
  action: string,
  subjectType: "landing_setting" | "landing_service" | "landing_step",
  subjectId: number,
) {
  return db.identityAuditEvent.create({
    data: {
      actorId,
      action,
      subjectType,
      subjectId,
    },
  });
}

function validId(id: unknown): number | null {
  const value = Number(id);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function isSlugTaken(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}

async function saveLandingSettings(
  db: PrismaClient,
  actor: AccessActor | null,
  input: unknown,
): Promise<LandingResult> {
  if (!actor || !canManageLanding(actor)) return denied;
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return invalid(fieldErrors(parsed.error));
  await db.$transaction([
    db.landingSetting.upsert({
      where: { id: 1 },
      update: parsed.data,
      create: { id: 1, ...parsed.data },
    }),
    audit(db, actor.id, "LANDING_SETTINGS_UPDATED", "landing_setting", 1),
  ]);
  return { ok: true, message: "Teks dan kontak tersimpan." };
}

async function createLandingService(
  db: PrismaClient,
  actor: AccessActor | null,
  input: unknown,
): Promise<LandingResult> {
  if (!actor || !canManageLanding(actor)) return denied;
  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) return invalid(fieldErrors(parsed.error));
  try {
    await db.$transaction(async (tx) => {
      const row = await tx.landingService.create({ data: parsed.data });
      await tx.identityAuditEvent.create({
        data: {
          actorId: actor.id,
          action: "LANDING_SERVICE_CREATED",
          subjectType: "landing_service",
          subjectId: row.id,
          details: { name: row.name, slug: row.slug },
        },
      });
    });
  } catch (error) {
    if (isSlugTaken(error))
      return invalid({ slug: "Anchor ini sudah dipakai layanan lain." });
    throw error;
  }
  return { ok: true, message: "Layanan ditambahkan." };
}

async function updateLandingService(
  db: PrismaClient,
  actor: AccessActor | null,
  rawId: unknown,
  input: unknown,
): Promise<LandingResult> {
  if (!actor || !canManageLanding(actor)) return denied;
  const id = validId(rawId);
  if (!id) return missing;
  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) return invalid(fieldErrors(parsed.error));
  try {
    const updated = await db.$transaction(async (tx) => {
      const { count } = await tx.landingService.updateMany({
        where: { id, deletedAt: null },
        data: parsed.data,
      });
      if (count === 0) return false;
      await tx.identityAuditEvent.create({
        data: {
          actorId: actor.id,
          action: "LANDING_SERVICE_UPDATED",
          subjectType: "landing_service",
          subjectId: id,
          details: { name: parsed.data.name, slug: parsed.data.slug },
        },
      });
      return true;
    });
    if (!updated) return missing;
  } catch (error) {
    if (isSlugTaken(error))
      return invalid({ slug: "Anchor ini sudah dipakai layanan lain." });
    throw error;
  }
  return { ok: true, message: "Layanan tersimpan." };
}

/** Soft delete: the row stays for history, the page stops showing it. */
async function deleteLandingService(
  db: PrismaClient,
  actor: AccessActor | null,
  rawId: unknown,
): Promise<LandingResult> {
  if (!actor || !canManageLanding(actor)) return denied;
  const id = validId(rawId);
  if (!id) return missing;
  const deleted = await db.$transaction(async (tx) => {
    const { count } = await tx.landingService.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) return false;
    await tx.identityAuditEvent.create({
      data: {
        actorId: actor.id,
        action: "LANDING_SERVICE_DELETED",
        subjectType: "landing_service",
        subjectId: id,
      },
    });
    return true;
  });
  return deleted ? { ok: true, message: "Layanan dihapus." } : missing;
}

async function createLandingStep(
  db: PrismaClient,
  actor: AccessActor | null,
  input: unknown,
): Promise<LandingResult> {
  if (!actor || !canManageLanding(actor)) return denied;
  const parsed = stepSchema.safeParse(input);
  if (!parsed.success) return invalid(fieldErrors(parsed.error));
  await db.$transaction(async (tx) => {
    const row = await tx.landingStep.create({ data: parsed.data });
    await tx.identityAuditEvent.create({
      data: {
        actorId: actor.id,
        action: "LANDING_STEP_CREATED",
        subjectType: "landing_step",
        subjectId: row.id,
        details: { title: row.title },
      },
    });
  });
  return { ok: true, message: "Langkah ditambahkan." };
}

async function updateLandingStep(
  db: PrismaClient,
  actor: AccessActor | null,
  rawId: unknown,
  input: unknown,
): Promise<LandingResult> {
  if (!actor || !canManageLanding(actor)) return denied;
  const id = validId(rawId);
  if (!id) return missing;
  const parsed = stepSchema.safeParse(input);
  if (!parsed.success) return invalid(fieldErrors(parsed.error));
  const updated = await db.$transaction(async (tx) => {
    const { count } = await tx.landingStep.updateMany({
      where: { id, deletedAt: null },
      data: parsed.data,
    });
    if (count === 0) return false;
    await tx.identityAuditEvent.create({
      data: {
        actorId: actor.id,
        action: "LANDING_STEP_UPDATED",
        subjectType: "landing_step",
        subjectId: id,
        details: { title: parsed.data.title },
      },
    });
    return true;
  });
  return updated ? { ok: true, message: "Langkah tersimpan." } : missing;
}

async function deleteLandingStep(
  db: PrismaClient,
  actor: AccessActor | null,
  rawId: unknown,
): Promise<LandingResult> {
  if (!actor || !canManageLanding(actor)) return denied;
  const id = validId(rawId);
  if (!id) return missing;
  const deleted = await db.$transaction(async (tx) => {
    const { count } = await tx.landingStep.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) return false;
    await tx.identityAuditEvent.create({
      data: {
        actorId: actor.id,
        action: "LANDING_STEP_DELETED",
        subjectType: "landing_step",
        subjectId: id,
      },
    });
    return true;
  });
  return deleted ? { ok: true, message: "Langkah dihapus." } : missing;
}

/**
 * Landing writes bound to one database client, so tests can pass a guarded
 * test client instead of the app's shared one.
 */
export function createLandingContentService(db: PrismaClient) {
  return {
    saveLandingSettings: (actor: AccessActor | null, input: unknown) =>
      saveLandingSettings(db, actor, input),
    createLandingService: (actor: AccessActor | null, input: unknown) =>
      createLandingService(db, actor, input),
    updateLandingService: (
      actor: AccessActor | null,
      id: unknown,
      input: unknown,
    ) => updateLandingService(db, actor, id, input),
    deleteLandingService: (actor: AccessActor | null, id: unknown) =>
      deleteLandingService(db, actor, id),
    createLandingStep: (actor: AccessActor | null, input: unknown) =>
      createLandingStep(db, actor, input),
    updateLandingStep: (
      actor: AccessActor | null,
      id: unknown,
      input: unknown,
    ) => updateLandingStep(db, actor, id, input),
    deleteLandingStep: (actor: AccessActor | null, id: unknown) =>
      deleteLandingStep(db, actor, id),
  };
}

export type LandingContentService = ReturnType<
  typeof createLandingContentService
>;
