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
const tag = `SP${randomUUID().slice(0, 10)}`;
const ids = { company: 0, office: 0, a: 0, b: 0, customers: [] as number[] };
let parties: typeof import("../../src/features/sales/server/parties");
let revenue: typeof import("../../src/features/sales/server/revenue");
const grants = ["view", "create", "update", "delete"];
const actor = (branchIds: number[], admin = false): AccessActor => ({
  id: 1,
  status: "ACTIVE",
  branchIds,
  group: {
    id: 1,
    name: "FAKE",
    status: "ACTIVE",
    deletedAt: null,
    permissions: admin
      ? [{ resource: "system_admin", action: "manage" }]
      : grants.flatMap((action) =>
          ["customer", "consignee"].map((resource) => ({ resource, action })),
        ),
  },
});

beforeAll(async () => {
  parties = await import("../../src/features/sales/server/parties");
  revenue = await import("../../src/features/sales/server/revenue");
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
  ids.a = (
    await db.branch.create({
      data: {
        officeId: ids.office,
        name: `${tag}A`,
        code: `${tag}A`,
        status: "ACTIVE",
      },
    })
  ).id;
  ids.b = (
    await db.branch.create({
      data: {
        officeId: ids.office,
        name: `${tag}B`,
        code: `${tag}B`,
        status: "ACTIVE",
      },
    })
  ).id;
});

afterAll(async () => {
  await db.transaction.deleteMany({ where: { awbNo: { startsWith: tag } } });
  await db.consignee.deleteMany({ where: { name: { startsWith: tag } } });
  await db.customerTaxProfile.deleteMany({
    where: { customer: { name: { startsWith: tag } } },
  });
  await db.customer.deleteMany({ where: { name: { startsWith: tag } } });
  await db.branch.deleteMany({ where: { id: { in: [ids.a, ids.b] } } });
  await db.office.deleteMany({ where: { id: ids.office } });
  await db.company.deleteMany({ where: { id: ids.company } });
  await db.$disconnect();
});

describe("customer and consignee maintenance", () => {
  it("creates, lists, updates and soft-deletes within the actor's branch", async () => {
    const me = actor([ids.a]);
    const created = await parties.saveParty(me, "customer", {
      name: `${tag} Customer`,
      email: "",
      branchId: String(ids.a),
    });
    const list = await parties.listParties(me, "customer", { search: tag });
    expect(list.items.map((i) => i.name)).toEqual([`${tag} Customer`]);
    await parties.saveParty(
      me,
      "customer",
      { name: `${tag} Customer 2`, branchId: String(ids.a) },
      created.id,
    );
    await parties.saveParty(me, "consignee", {
      name: `${tag} Penerima`,
      customerId: String(created.id),
      branchId: String(ids.a),
    });
    expect(
      (await parties.listParties(me, "consignee", { search: tag })).items[0]
        ?.columns,
    ).toContain(`${tag} Customer 2`);
    await parties.deleteParty(me, "customer", created.id);
    expect(
      (await parties.listParties(me, "customer", { search: tag })).total,
    ).toBe(0);
    expect(
      (await db.customer.findUnique({ where: { id: created.id } }))?.deletedAt,
    ).not.toBeNull();
  });

  it("saves the provider form fields: Kabupaten, POD, Status, NPWP and Data Account", async () => {
    const me = actor([ids.a]);
    const regency = await db.regency.create({
      data: { name: `${tag} Kab`, status: "ACTIVE" },
    });
    try {
      const created = await parties.saveParty(me, "customer", {
        name: `${tag} Lengkap`,
        branchId: String(ids.a),
        regencyId: String(regency.id),
        fax: "021-1",
        podRequired: "1",
        status: "INACTIVE",
        taxNumber: "01.234.567.8-901.000",
        taxName: "PT Lengkap",
        taxCity: "Jakarta",
        accountCode: "",
        maxDebt: "1.500.000",
      });
      const stored = await db.customer.findUniqueOrThrow({
        where: { id: created.id },
        include: { taxProfile: true },
      });
      expect(stored).toMatchObject({
        regencyId: regency.id,
        fax: "021-1",
        podRequired: true,
        status: "INACTIVE",
        accountCode: parties.customerAccountCode(created.id),
      });
      expect(stored.maxDebt?.toString()).toBe("1500000");
      expect(stored.taxProfile).toMatchObject({
        taxNumber: "01.234.567.8-901.000",
        registeredName: "PT Lengkap",
        city: "Jakarta",
      });
      const row = (
        await parties.listParties(me, "customer", { search: `${tag} Lengkap` })
      ).items[0];
      expect(row?.columns).toEqual([
        String(created.id),
        `${tag} Lengkap`,
        parties.customerAccountCode(created.id),
        null,
        null,
        null,
        `${tag}A`,
        "OFF",
      ]);
      // An update that leaves the NPWP tab out keeps the stored NPWP.
      await parties.saveParty(
        me,
        "customer",
        { name: `${tag} Lengkap`, branchId: String(ids.a) },
        created.id,
      );
      expect(
        (
          await db.customerTaxProfile.findUniqueOrThrow({
            where: { customerId: created.id },
          })
        ).taxNumber,
      ).toBe("01.234.567.8-901.000");
      await expect(
        parties.saveParty(me, "customer", {
          name: `${tag} Salah`,
          branchId: String(ids.a),
          maxDebt: "abc",
        }),
      ).rejects.toThrow();

      const consignee = await parties.saveParty(me, "consignee", {
        name: `${tag} Penerima Lengkap`,
        address1: "Jl. Satu",
        address2: "Blok B",
        regencyId: String(regency.id),
        fax: "021-2",
        email: "penerima@example.com",
        branchId: String(ids.a),
        status: "INACTIVE",
      });
      expect(
        await db.consignee.findUniqueOrThrow({ where: { id: consignee.id } }),
      ).toMatchObject({
        address2: "Blok B",
        regencyId: regency.id,
        fax: "021-2",
        email: "penerima@example.com",
        status: "INACTIVE",
      });
      expect(
        (
          await parties.listParties(me, "consignee", {
            search: `${tag} Penerima Lengkap`,
          })
        ).items[0]?.columns,
      ).toEqual([
        `${tag} Penerima Lengkap`,
        "Jl. Satu, Blok B",
        `${tag} Kab`,
        null,
        null,
        null,
        `${tag}A`,
        "OFF",
      ]);
    } finally {
      await db.consignee.deleteMany({
        where: { name: { startsWith: `${tag} Penerima Lengkap` } },
      });
      await db.customerTaxProfile.deleteMany({
        where: { customer: { name: { startsWith: tag } } },
      });
      await db.customer.deleteMany({
        where: { name: { startsWith: `${tag} Lengkap` } },
      });
      await db.regency.delete({ where: { id: regency.id } });
    }
  });

  it("denies other branches and requires an owned branch for non-admins", async () => {
    const other = await parties.saveParty(actor([], true), "customer", {
      name: `${tag} Other`,
      branchId: String(ids.b),
    });
    const me = actor([ids.a]);
    expect(
      (await parties.listParties(me, "customer", { search: `${tag} Other` }))
        .total,
    ).toBe(0);
    await expect(
      parties.saveParty(me, "customer", { name: `${tag} X` }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      parties.deleteParty(me, "customer", other.id),
    ).rejects.toMatchObject({
      status: 403,
    });
    const viewer = {
      ...me,
      group: {
        ...me.group,
        permissions: [{ resource: "customer", action: "view" }],
      },
    } as AccessActor;
    await expect(
      parties.saveParty(viewer, "customer", {
        name: `${tag} Y`,
        branchId: String(ids.a),
      }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("lists every visible customer with monthly revenue and growth", async () => {
    const me = actor([ids.a]);
    const grow = await parties.saveParty(me, "customer", {
      name: `${tag} Grow`,
      branchId: String(ids.a),
    });
    const fresh = await parties.saveParty(me, "customer", {
      name: `${tag} Fresh`,
      branchId: String(ids.a),
    });
    await parties.saveParty(me, "customer", {
      name: `${tag} Idle`,
      branchId: String(ids.a),
    });
    const other = await parties.saveParty(actor([], true), "customer", {
      name: `${tag} Hidden`,
      branchId: String(ids.b),
    });
    const tx = (n: string, customerId: number, date: string, biaya: string) =>
      db.transaction.create({
        data: {
          awbNo: `${tag}-${n}`,
          originBranchId: ids.a,
          customerId,
          transactionDate: new Date(date),
          biaya,
        },
      });
    await tx("1", grow.id, "2026-10-10T00:00:00Z", "100.00");
    await tx("2", grow.id, "2026-11-10T00:00:00Z", "150.00");
    await tx("3", fresh.id, "2026-11-11T00:00:00Z", "50.00");
    await tx("4", other.id, "2026-11-11T00:00:00Z", "999.00");
    const rows = await revenue.customerRevenue(me, "2026-11", tag);
    expect(rows.map((r) => [r.name, r.revenue, r.growth])).toEqual([
      [`${tag} Grow`, "150.00", "50.0%"],
      [`${tag} Fresh`, "50.00", "Baru"],
      [`${tag} Idle`, "0", null],
    ]);
  });
});
