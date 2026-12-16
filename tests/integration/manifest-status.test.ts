import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AccessActor } from "../../src/features/identity/permissions";
import { PrismaClient } from "../../src/lib/db/generated/client";
import { testDatabaseUrl } from "../support/test-database-url";

const url = testDatabaseUrl(
  process.env.TEST_DATABASE_URL,
  process.env.DATABASE_URL,
);
// The service uses the shared prisma singleton; point it at the guarded test DB.
process.env.DATABASE_URL = url;
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url }),
});
const tag = `MS${randomUUID().slice(0, 10)}`;
const ids = {
  company: 0,
  office: 0,
  user: 0,
  branches: [] as number[],
  manifests: [] as number[],
  transactions: [] as number[],
};
let service: typeof import("../../src/features/shipments/server/manifest-status-service");
let manifests: typeof import("../../src/features/shipments/server/manifests-service");
let scans: typeof import("../../src/features/shipments/server/manifest-scan");

const actor = (
  branchIds: number[],
  actions: string[] = ["view", "update"],
): AccessActor => ({
  id: ids.user,
  status: "ACTIVE",
  branchIds,
  group: {
    id: 1,
    name: "FAKE",
    status: "ACTIVE",
    deletedAt: null,
    permissions: actions.map((action) => ({ resource: "manifest", action })),
  },
});

async function manifest(suffix: string) {
  const [a, b] = ids.branches;
  const row = await db.manifest.create({
    data: {
      manifestNo: `${tag}-${suffix}`,
      branchId: a,
      originBranchId: a,
      destinationBranchId: b,
    },
  });
  ids.manifests.push(row.id);
  return row.id;
}

async function awb(suffix: string, status: string, manifestId: number) {
  const [a, b] = ids.branches;
  const row = await db.transaction.create({
    data: {
      awbNo: `${tag}-${suffix}`,
      originBranchId: a,
      destinationBranchId: b,
      koli: 1,
      status,
    },
  });
  ids.transactions.push(row.id);
  await db.manifestItem.create({
    data: { manifestId, transactionId: row.id },
  });
  return row.id;
}

beforeAll(async () => {
  service = await import(
    "../../src/features/shipments/server/manifest-status-service"
  );
  manifests = await import(
    "../../src/features/shipments/server/manifests-service"
  );
  scans = await import("../../src/features/shipments/server/manifest-scan");
  ids.company = (
    await db.company.create({
      data: { name: tag, isDepositAgent: false, showPriceOnPrint: false },
    })
  ).id;
  ids.office = (
    await db.office.create({
      data: { companyId: ids.company, name: tag, code: tag, status: "ACTIVE" },
    })
  ).id;
  for (let i = 0; i < 2; i++)
    ids.branches.push(
      (
        await db.branch.create({
          data: {
            officeId: ids.office,
            name: `FAKE ${tag} ${i}`,
            code: `${tag}${i}`,
            status: "ACTIVE",
          },
        })
      ).id,
    );
  ids.user = (
    await db.user.create({
      data: {
        name: "FAKE manifest status user",
        email: `${randomUUID()}@example.invalid`,
        status: "ACTIVE",
      },
    })
  ).id;
});

afterAll(async () => {
  await db.manifestScan.deleteMany({
    where: { manifestId: { in: ids.manifests } },
  });
  await db.manifestStatusHistory.deleteMany({
    where: { manifestId: { in: ids.manifests } },
  });
  await db.transactionStatusHistory.deleteMany({
    where: { transactionId: { in: ids.transactions } },
  });
  await db.manifestItem.deleteMany({
    where: { manifestId: { in: ids.manifests } },
  });
  await db.manifest.deleteMany({ where: { id: { in: ids.manifests } } });
  await db.transaction.deleteMany({ where: { id: { in: ids.transactions } } });
  await db.user.deleteMany({ where: { id: ids.user } });
  await db.branch.deleteMany({ where: { id: { in: ids.branches } } });
  await db.office.deleteMany({ where: { id: ids.office } });
  await db.company.deleteMany({ where: { id: ids.company } });
  await db.$disconnect();
});

describe("manifest status flow", () => {
  it("moves Draft to Closed, records history and puts AWBs In Transit on departure", async () => {
    const [a, b] = ids.branches;
    const id = await manifest("FLOW");
    const open = await awb("OPEN", "Open", id);
    const returned = await awb("RET", "Returned", id);
    const moving = await awb("MOV", "In Transit", id);
    const cancelled = await awb("CAN", "Cancelled", id);
    const origin = actor([a]);
    const destination = actor([b]);

    await expect(
      scans.scanKoli(origin, id, "TRANSIT", `${tag}-OPEN`),
    ).rejects.toThrow(/Draft/);

    await service.changeManifestStatus(origin, id, "Loaded", "Draft");
    // Loaded locks the contents.
    await expect(
      manifests.assignTransactionToManifest(
        { manifestId: id, transactionId: open },
        origin,
      ),
    ).rejects.toThrow("MANIFEST_NOT_ASSIGNABLE");

    const departed = await service.changeManifestStatus(
      origin,
      id,
      "In Transit",
      "Loaded",
    );
    expect(departed.awbInTransit).toBe(2);
    expect(departed.awbSkipped).toEqual([
      { awbNo: `${tag}-CAN`, status: "Cancelled" },
    ]);
    const statuses = await db.transaction.findMany({
      where: { id: { in: [open, returned, moving, cancelled] } },
      orderBy: { id: "asc" },
      select: { status: true },
    });
    expect(statuses.map((s) => s.status)).toEqual([
      "In Transit",
      "In Transit",
      "In Transit",
      "Cancelled",
    ]);
    const awbHistory = await db.transactionStatusHistory.findMany({
      where: { transactionId: { in: [open, returned, moving, cancelled] } },
      orderBy: { transactionId: "asc" },
    });
    expect(awbHistory).toMatchObject([
      {
        transactionId: open,
        priorStatus: "Open",
        newStatus: "In Transit",
        reason: `MANIFEST_DEPARTED ${tag}-FLOW`,
        actorId: ids.user,
      },
      { transactionId: returned, priorStatus: "Returned" },
    ]);

    // Scans now work: the manifest is no longer Draft.
    await expect(
      scans.scanKoli(destination, id, "INBOUND", `${tag}-OPEN`),
    ).resolves.toMatchObject({ piece: 1 });

    // The destination branch marks arrival and closes.
    await service.changeManifestStatus(
      destination,
      id,
      "Arrived",
      "In Transit",
    );
    await service.changeManifestStatus(destination, id, "Closed", "Arrived");

    const history = await db.manifestStatusHistory.findMany({
      where: { manifestId: id },
      orderBy: { id: "asc" },
    });
    expect(history.map((h) => [h.priorStatus, h.newStatus, h.actorId])).toEqual(
      [
        ["Draft", "Loaded", ids.user],
        ["Loaded", "In Transit", ids.user],
        ["In Transit", "Arrived", ids.user],
        ["Arrived", "Closed", ids.user],
      ],
    );
    expect(
      (await db.manifest.findUniqueOrThrow({ where: { id } })).status,
    ).toBe("Closed");
  });

  it("refuses skipped steps, stale pages, empty loads and other branches", async () => {
    const [a, b] = ids.branches;
    const id = await manifest("RULES");
    const origin = actor([a]);
    await expect(
      service.changeManifestStatus(origin, id, "Loaded", "Draft"),
    ).rejects.toThrow(/minimal satu AWB/);
    await awb("R1", "Open", id);
    await expect(
      service.changeManifestStatus(origin, id, "In Transit", "Draft"),
    ).rejects.toThrow(/tidak bisa diubah/);
    await expect(
      service.changeManifestStatus(origin, id, "Loaded", "Loaded"),
    ).rejects.toThrow(/sudah berubah/);
    await expect(
      service.changeManifestStatus(origin, id, "Bogus", "Draft"),
    ).rejects.toThrow(/tidak dikenal/);
    // The destination branch cannot load or dispatch; that is the sender's.
    await expect(
      service.changeManifestStatus(actor([b]), id, "Loaded", "Draft"),
    ).rejects.toThrow(/asal/);
    await expect(
      service.changeManifestStatus(actor([a + 9999]), id, "Loaded", "Draft"),
    ).rejects.toMatchObject({ code: "FORBIDDEN_BRANCH" });
    await expect(
      service.changeManifestStatus(actor([a], ["view"]), id, "Loaded", "Draft"),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(
      (await db.manifest.findUniqueOrThrow({ where: { id } })).status,
    ).toBe("Draft");
    expect(
      await db.manifestStatusHistory.count({ where: { manifestId: id } }),
    ).toBe(0);
  });

  it("lets only one of two concurrent clicks change the status", async () => {
    const [a] = ids.branches;
    const id = await manifest("RACE");
    await awb("RACE1", "Open", id);
    const origin = actor([a]);
    const results = await Promise.allSettled([
      service.changeManifestStatus(origin, id, "Loaded", "Draft"),
      service.changeManifestStatus(origin, id, "Loaded", "Draft"),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(
      await db.manifestStatusHistory.count({ where: { manifestId: id } }),
    ).toBe(1);
  });
});
