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
// The services use the shared prisma singleton; point it at the guarded test DB.
process.env.DATABASE_URL = url;
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url }),
});
const tag = `LD${randomUUID().slice(0, 8)}`;
const ids = { company: 0, office: 0, a: 0, b: 0, tx: [] as number[] };
const actor = (branchIds: number[]): AccessActor => ({
  id: 1,
  status: "ACTIVE",
  branchIds,
  group: {
    id: 1,
    name: "FAKE",
    status: "ACTIVE",
    deletedAt: null,
    permissions: [
      { resource: "transaction", action: "view" },
      { resource: "transaction", action: "create" },
    ],
  },
});
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

beforeAll(async () => {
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
  for (const k of ["a", "b"] as const)
    ids[k] = (
      await db.branch.create({
        data: {
          officeId: ids.office,
          name: `${tag}${k}`,
          code: `${tag}${k}`,
          status: "ACTIVE",
        },
      })
    ).id;
  for (const [suffix, age, receiver] of [
    ["NEW", 1, "Budi 100% Jaya"],
    ["OLD", 60, "Budi Lama"],
  ] as const)
    ids.tx.push(
      (
        await db.transaction.create({
          data: {
            awbNo: `${tag}-${suffix}`,
            originBranchId: ids.a,
            destinationBranchId: ids.b,
            transactionDate: daysAgo(age),
            receiverName: receiver,
            koli: 1,
            kilo: "1",
            biaya: "10000",
          },
        })
      ).id,
    );
  await db.customer.createMany({
    data: [
      { name: `${tag} Pelanggan Satu`, branchId: ids.a },
      { name: `${tag} Pelanggan_Dua`, branchId: ids.a },
      { name: `${tag} Pelanggan Lain`, branchId: ids.b },
    ],
  });
});

afterAll(async () => {
  await db.transaction.deleteMany({ where: { id: { in: ids.tx } } });
  await db.customer.deleteMany({ where: { name: { startsWith: tag } } });
  await db.branch.deleteMany({ where: { id: { in: [ids.a, ids.b] } } });
  await db.office.deleteMany({ where: { id: ids.office } });
  await db.company.deleteMany({ where: { id: ids.company } });
  await db.$disconnect();
});

describe("Status Pengantaran on large tables", () => {
  it("searches the last 30 days by default and widens on request", async () => {
    const { listShipmentStatus } = await import(
      "../../src/features/shipments/server/status-list"
    );
    const inA = actor([ids.a]);
    const recent = await listShipmentStatus(inA, { search: tag });
    expect(recent.rows.map((r) => r.awbNo)).toEqual([`${tag}-NEW`]);
    const wide = await listShipmentStatus(inA, {
      search: tag,
      from: recent.to.replace(/^\d{4}/, (y) => String(Number(y) - 1)),
    });
    expect(wide.rows.map((r) => r.awbNo).sort()).toEqual([
      `${tag}-NEW`,
      `${tag}-OLD`,
    ]);
  });

  it("finds a full AWB number outside the date range", async () => {
    const { listShipmentStatus } = await import(
      "../../src/features/shipments/server/status-list"
    );
    const found = await listShipmentStatus(actor([ids.a]), {
      search: `${tag}-OLD`,
    });
    expect(found.rows.map((r) => r.awbNo)).toEqual([`${tag}-OLD`]);
  });

  it("treats % and _ in the search as plain characters", async () => {
    const { listShipmentStatus } = await import(
      "../../src/features/shipments/server/status-list"
    );
    const inA = actor([ids.a]);
    expect(
      (await listShipmentStatus(inA, { search: "100%" })).rows.map(
        (r) => r.awbNo,
      ),
    ).toContain(`${tag}-NEW`);
    // A lone % would match every AWB if it were a wildcard.
    expect((await listShipmentStatus(inA, { search: "%" })).total).toBe(
      (await listShipmentStatus(inA, { search: "100%" })).total,
    );
  });
});

describe("customer picker", () => {
  it("pages and searches the actor's customers on the server", async () => {
    const { searchCustomerOptions } = await import(
      "../../src/features/bookings/server/queries"
    );
    const inA = actor([ids.a]);
    const mine = await searchCustomerOptions(inA, { search: tag });
    expect(mine.rows.map((r) => r.name)).toEqual([
      `${tag} Pelanggan Satu`,
      `${tag} Pelanggan_Dua`,
    ]);
    const literal = await searchCustomerOptions(inA, {
      search: `${tag} Pelanggan_`,
    });
    expect(literal.rows.map((r) => r.name)).toEqual([`${tag} Pelanggan_Dua`]);
  });
});
