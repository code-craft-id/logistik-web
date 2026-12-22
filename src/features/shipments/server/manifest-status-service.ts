import "server-only";

import { ALLOWED_TRANSITIONS } from "@/features/bookings/status";
import {
  type AccessActor,
  isAdministrator,
  permitsBranch,
} from "@/features/identity/permissions";
import {
  assertPermission,
  IdentityError,
} from "@/features/identity/server/access";
import { ModulError } from "@/features/modul/server/common";
import { prisma } from "@/lib/db";
import {
  canTransitionManifestStatus,
  isManifestStatus,
  MANIFEST_STATUS,
  type ManifestStatus,
  manifestStatusSide,
} from "../manifest-status";

export type ManifestStatusChange = {
  manifestNo: string;
  priorStatus: string;
  status: ManifestStatus;
  /** AWBs moved to In Transit when the manifest departed. */
  awbInTransit: number;
  /** AWBs left as they were on departure (already final), with their status. */
  awbSkipped: { awbNo: string; status: string }[];
};

/**
 * Move a manifest one step along ALLOWED_MANIFEST_TRANSITIONS, as one
 * database transaction: lock the manifest row, check permission, branch
 * side, expected current status and the transition rule, update the status
 * only if it is still the one read, and write ManifestStatusHistory (actor,
 * time, prior and new status).
 *
 * Loaded needs at least one active AWB. In Transit (departure) also moves
 * each active AWB on the manifest from Open or Returned to In Transit, with
 * its own TransactionStatusHistory row (reason MANIFEST_DEPARTED). AWBs that
 * are already In Transit stay as they are; AWBs whose status cannot go to
 * In Transit (Delivered, Cancelled) are left unchanged and reported back.
 */
export async function changeManifestStatus(
  actor: AccessActor,
  manifestId: number,
  nextStatus: string,
  expectedStatus: string,
): Promise<ManifestStatusChange> {
  assertPermission(actor, "update", "manifest");
  if (!Number.isSafeInteger(manifestId) || manifestId <= 0)
    throw new ModulError("Manifest tidak ditemukan.");
  if (!isManifestStatus(nextStatus))
    throw new ModulError("Status manifest tidak dikenal.");
  const next = nextStatus;

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM manifests WHERE id = ${manifestId} FOR UPDATE`;
    const manifest = await tx.manifest.findFirst({
      where: { id: manifestId, deletedAt: null },
      select: {
        id: true,
        manifestNo: true,
        status: true,
        branchId: true,
        originBranchId: true,
        destinationBranchId: true,
      },
    });
    if (!manifest) throw new ModulError("Manifest tidak ditemukan.");

    const side = manifestStatusSide(next);
    const branches = [
      manifest.branchId,
      side === "ORIGIN"
        ? manifest.originBranchId
        : manifest.destinationBranchId,
    ].filter((b): b is number => b !== null);
    if (
      !isAdministrator(actor) &&
      !branches.some((b) => permitsBranch(actor, b))
    )
      throw new IdentityError(
        "FORBIDDEN_BRANCH",
        403,
        side === "ORIGIN"
          ? "Hanya cabang pemilik atau asal manifest yang bisa memuat dan memberangkatkan."
          : "Hanya cabang pemilik atau tujuan manifest yang bisa menandai tiba, terkirim, atau menutup.",
      );

    const prior = manifest.status;
    if (prior !== expectedStatus)
      throw new ModulError(
        `Status manifest sudah berubah menjadi ${prior}. Muat ulang halaman.`,
      );
    if (!canTransitionManifestStatus(prior, next))
      throw new ModulError(`Status ${prior} tidak bisa diubah ke ${next}.`);

    const items = await tx.manifestItem.findMany({
      where: { manifestId, releasedAt: null, deletedAt: null },
      orderBy: { id: "asc" },
      select: {
        transaction: {
          select: { id: true, awbNo: true, status: true, deletedAt: true },
        },
      },
    });
    if (next === MANIFEST_STATUS.LOADED && items.length === 0)
      throw new ModulError(
        "Tambahkan minimal satu AWB sebelum manifest dimuat.",
      );

    const updated = await tx.manifest.updateMany({
      where: { id: manifestId, status: prior, deletedAt: null },
      data: { status: next },
    });
    if (updated.count !== 1)
      throw new ModulError(
        "Status manifest berubah bersamaan. Muat ulang halaman.",
      );
    await tx.manifestStatusHistory.create({
      data: {
        manifestId,
        priorStatus: prior,
        newStatus: next,
        actorId: actor.id,
      },
    });

    let awbInTransit = 0;
    const awbSkipped: { awbNo: string; status: string }[] = [];
    if (next === MANIFEST_STATUS.IN_TRANSIT) {
      for (const { transaction: t } of items) {
        if (t.deletedAt || t.status === "In Transit") continue;
        const awbNo = t.awbNo ?? `#${t.id}`;
        if (!(ALLOWED_TRANSITIONS[t.status] ?? []).includes("In Transit")) {
          awbSkipped.push({ awbNo, status: t.status });
          continue;
        }
        const moved = await tx.transaction.updateMany({
          where: { id: t.id, status: t.status, deletedAt: null },
          data: { status: "In Transit" },
        });
        if (moved.count !== 1)
          throw new ModulError(
            `Status AWB ${awbNo} berubah bersamaan. Muat ulang halaman.`,
          );
        await tx.transactionStatusHistory.create({
          data: {
            transactionId: t.id,
            priorStatus: t.status,
            newStatus: "In Transit",
            reason: `MANIFEST_DEPARTED ${manifest.manifestNo}`,
            actorId: actor.id,
          },
        });
        awbInTransit++;
      }
    }

    return {
      manifestNo: manifest.manifestNo,
      priorStatus: prior,
      status: next,
      awbInTransit,
      awbSkipped,
    };
  });
}
