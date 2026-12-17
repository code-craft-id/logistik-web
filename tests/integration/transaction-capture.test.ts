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
const tag = `TC${randomUUID().slice(0, 10)}`;
const ids = {
  company: 0,
  office: 0,
  branch: 0,
  other: 0,
  user: 0,
  customer: 0,
  foreign: 0,
  mode: 0,
  cost: 0,
  tx: [] as number[],
};
let service: typeof import("../../src/features/bookings/server/service");
const actor = (branchIds: number[]): AccessActor => ({
  id: ids.user,
  status: "ACTIVE",
  branchIds,
  group: {
    id: 1,
    name: "FAKE",
    status: "ACTIVE",
    deletedAt: null,
    permissions: [{ resource: "transaction", action: "create" }],
  },
});

beforeAll(async () => {
  service = await import("../../src/features/bookings/server/service");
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
  ids.branch = (
    await db.branch.create({
      data: {
        officeId: ids.office,
        name: `${tag}A`,
        code: `${tag}A`,
        status: "ACTIVE",
      },
    })
  ).id;
  ids.other = (
    await db.branch.create({
      data: {
        officeId: ids.office,
        name: `${tag}B`,
        code: `${tag}B`,
        status: "ACTIVE",
      },
    })
  ).id;
  ids.user = (
    await db.user.create({
      data: {
        name: "FAKE capture user",
        email: `${randomUUID()}@example.invalid`,
        status: "ACTIVE",
      },
    })
  ).id;
  ids.customer = (
    await db.customer.create({
      data: { name: `${tag} customer`, branchId: ids.branch },
    })
  ).id;
  ids.foreign = (
    await db.customer.create({
      data: { name: `${tag} foreign`, branchId: ids.other },
    })
  ).id;
  ids.mode = (
    await db.transportMode.create({
      data: { name: `${tag} DARAT`, divider: "4000" },
    })
  ).id;
  ids.cost = (
    await db.costType.create({
      data: { name: `${tag} CASH`, status: "INACTIVE" },
    })
  ).id;
});

afterAll(async () => {
  await db.transactionStatusHistory.deleteMany({
    where: { transactionId: { in: ids.tx } },
  });
  await db.transaction.deleteMany({ where: { id: { in: ids.tx } } });
  await db.customer.deleteMany({
    where: { id: { in: [ids.customer, ids.foreign] } },
  });
  await db.transportMode.deleteMany({ where: { id: ids.mode } });
  await db.costType.deleteMany({ where: { id: ids.cost } });
  await db.user.deleteMany({ where: { id: ids.user } });
  await db.branch.deleteMany({
    where: { id: { in: [ids.branch, ids.other] } },
  });
  await db.office.deleteMany({ where: { id: ids.office } });
  await db.company.deleteMany({ where: { id: ids.company } });
  await db.$disconnect();
});

describe("Entry AWB capture fields", () => {
  it("stores customer, mode, description and remarks", async () => {
    const result = await service.createTransaction(
      {
        awbNo: `${tag}-1`,
        originBranchId: ids.branch,
        customerId: ids.customer,
        transportModeId: ids.mode,
        description: "Dokumen",
        remarks: "Fragile",
      },
      actor([ids.branch]),
    );
    ids.tx.push(result.transaction.id);
    expect(result.transaction).toMatchObject({
      customerId: ids.customer,
      transportModeId: ids.mode,
      description: "Dokumen",
      remarks: "Fragile",
    });
  });

  it("rejects out-of-scope customers and inactive masters", async () => {
    await expect(
      service.createTransaction(
        {
          awbNo: `${tag}-2`,
          originBranchId: ids.branch,
          customerId: ids.foreign,
        },
        actor([ids.branch]),
      ),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      service.createTransaction(
        { awbNo: `${tag}-3`, originBranchId: ids.branch, costTypeId: ids.cost },
        actor([ids.branch]),
      ),
    ).rejects.toThrow("VALIDATION_MASTER_NOT_FOUND");
  });

  it("lets a branch user send an AWB to another active branch, like the provider app", async () => {
    const result = await service.createTransaction(
      {
        awbNo: `${tag}-X1`,
        originBranchId: ids.branch,
        destinationBranchId: ids.other,
      },
      actor([ids.branch]),
    );
    ids.tx.push(result.transaction.id);
    expect(result.transaction).toMatchObject({
      originBranchId: ids.branch,
      destinationBranchId: ids.other,
    });
    // The destination branch still sees it (On Site Inbound, Modul scope).
    const { transactionScope } = await import(
      "../../src/features/modul/server/common"
    );
    const seen = await db.transaction.findFirst({
      where: {
        id: result.transaction.id,
        ...transactionScope(actor([ids.other])),
      },
      select: { id: true },
    });
    expect(seen?.id).toBe(result.transaction.id);
    // Asal stays limited to the user's own branches.
    await expect(
      service.createTransaction(
        {
          awbNo: `${tag}-X2`,
          originBranchId: ids.other,
          destinationBranchId: ids.branch,
        },
        actor([ids.branch]),
      ),
    ).rejects.toMatchObject({ status: 403 });
    // An inactive destination branch is refused.
    const inactive = await db.branch.create({
      data: {
        officeId: ids.office,
        name: `${tag}C`,
        code: `${tag}C`,
        status: "INACTIVE",
      },
    });
    try {
      await expect(
        service.createTransaction(
          {
            awbNo: `${tag}-X3`,
            originBranchId: ids.branch,
            destinationBranchId: inactive.id,
          },
          actor([ids.branch]),
        ),
      ).rejects.toThrow("VALIDATION_MASTER_NOT_FOUND");
    } finally {
      await db.branch.delete({ where: { id: inactive.id } });
    }
  });

  it("numbers automatic AWBs per branch and month without duplicates", async () => {
    const date = new Date("2026-11-05T00:00:00.000Z");
    const made = await Promise.all(
      [1, 2, 3].map((n) =>
        service.createTransaction(
          {
            originBranchId: ids.branch,
            autoAwb: true,
            transactionDate: date,
            idempotencyKey: `${tag}-auto-${n}`,
          },
          actor([ids.branch]),
        ),
      ),
    );
    for (const m of made) ids.tx.push(m.transaction.id);
    const numbers = made.map((m) => m.transaction.awbNo ?? "").sort();
    const code = (
      await db.branch.findUniqueOrThrow({ where: { id: ids.branch } })
    ).code
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10);
    expect(numbers).toEqual([
      `${code}261100001`,
      `${code}261100002`,
      `${code}261100003`,
    ]);
    // A retried request with the same key returns the same AWB.
    const again = await service.createTransaction(
      {
        originBranchId: ids.branch,
        autoAwb: true,
        transactionDate: date,
        idempotencyKey: `${tag}-auto-1`,
      },
      actor([ids.branch]),
    );
    expect(again.created).toBe(false);
  });

  it("prices Harga/Kg, Harga/Koli and Trucking on the server", async () => {
    const base = { originBranchId: ids.branch };
    const kg = await service.createTransaction(
      {
        ...base,
        awbNo: `${tag}-kg`,
        kilo: "3.5",
        volume: "4",
        pricingType: "KG",
        pricePerKg: "10000",
        minWeight: "5",
        otherFee: "1000",
        packingFee: "2000",
        pickupFee: "3000",
        discountPercent: "10",
        ppnPercent: "11",
        biaya: "1",
      },
      actor([ids.branch]),
    );
    const koli = await service.createTransaction(
      {
        ...base,
        awbNo: `${tag}-koli`,
        koli: 3,
        pricingType: "KOLI",
        pricePerKg: "25000",
      },
      actor([ids.branch]),
    );
    const manual = await service.createTransaction(
      { ...base, awbNo: `${tag}-manual`, kilo: "2", biaya: "75000" },
      actor([ids.branch]),
    );
    ids.tx.push(kg.transaction.id, koli.transaction.id, manual.transaction.id);
    // Terberat 4; billed max(4, 5) = 5 x 10000 + 6000 = 56000; -10% = 50400; +11% = 55944.
    expect(kg.transaction.chargeableWeight?.toString()).toBe("4");
    expect(kg.transaction.totalCost?.toString()).toBe("56000");
    expect(kg.transaction.biaya?.toString()).toBe("55944");
    expect(koli.transaction.biaya?.toString()).toBe("75000");
    expect(manual.transaction.biaya?.toString()).toBe("75000");
    expect(manual.transaction.totalCost).toBeNull();
  });

  it("numbers bookings like AWBs and refuses a duplicate typed number", async () => {
    const date = new Date("2026-11-07T00:00:00.000Z");
    const made = await Promise.all(
      [1, 2].map(() =>
        service.createBooking(
          { branchId: ids.branch, autoBookingNo: true, bookingDate: date },
          actor([ids.branch]),
        ),
      ),
    );
    const code = (
      await db.branch.findUniqueOrThrow({ where: { id: ids.branch } })
    ).code
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10);
    expect(made.map((b) => b.bookingNo).sort()).toEqual([
      `B-${code}261100001`,
      `B-${code}261100002`,
    ]);
    const typed = await service.createBooking(
      { branchId: ids.branch, bookingNo: `${tag}-BOOK` },
      actor([ids.branch]),
    );
    await expect(
      service.createBooking(
        { branchId: ids.branch, bookingNo: `${tag}-BOOK` },
        actor([ids.branch]),
      ),
    ).rejects.toThrow("BOOKING_NO_CONFLICT");
    await db.booking.deleteMany({
      where: { id: { in: [...made.map((b) => b.id), typed.id] } },
    });
  });

  it("keeps the booking's Dimensi rows with Biaya Packing and Keterangan", async () => {
    const booking = await service.createBooking(
      {
        branchId: ids.branch,
        bookingNo: `${tag}-DIM`,
        koli: 1,
        transportModeId: ids.mode,
        chargeableWeight: "50",
        dimensionRows: [
          {
            length: "100",
            width: "50",
            height: "40",
            kilo: "5",
            packed: true,
            packing: "15000",
            note: "FAKE peti",
          },
        ],
      },
      actor([ids.branch]),
    );
    try {
      const stored = await db.booking.findUniqueOrThrow({
        where: { id: booking.id },
        select: { dimensionRows: true, packingFee: true },
      });
      expect(stored.packingFee?.toString()).toBe("15000");
      expect(stored.dimensionRows).toEqual([
        {
          length: "100",
          width: "50",
          height: "40",
          kilo: "5",
          packed: true,
          packing: "15000",
          note: "FAKE peti",
        },
      ]);
    } finally {
      await db.booking.delete({ where: { id: booking.id } });
    }
  });

  it("saves the booking form like the provider: route, masters, price and courier", async () => {
    const courier = await db.courier.create({
      data: {
        name: `${tag} kurir`,
        address: "-",
        nationalIdNumber: "1",
        phone: "1",
        branchId: ids.branch,
      },
    });
    const otherCourier = await db.courier.create({
      data: {
        name: `${tag} kurir lain`,
        address: "-",
        nationalIdNumber: "2",
        phone: "2",
        branchId: ids.other,
      },
    });
    const destination = await db.branch.findUniqueOrThrow({
      where: { id: ids.other },
    });
    const booking = await service.createBooking(
      {
        branchId: ids.branch,
        autoBookingNo: true,
        destinationBranchId: ids.other,
        transportModeId: ids.mode,

        courierId: courier.id,
        senderAddress: "Jl. Uji 1",
        receiverPhone: "0812",
        kilo: "3",
        volume: "4.5",
        pricePerKg: "10000",
        minWeight: "5",
      },
      actor([ids.branch]),
    );
    expect(booking).toMatchObject({
      destinationBranchId: ids.other,
      destination: destination.name,
      courierId: courier.id,
      status: "WAITING TO PICKUP",
      senderAddress: "Jl. Uji 1",
    });
    expect(booking.assignedAt).not.toBeNull();
    // max(4.5, min 5) x 10.000
    expect(booking.chargeableWeight?.toString()).toBe("4.5");
    expect(booking.biaya?.toString()).toBe("50000");
    // Kurir must belong to the booking's origin branch.
    await expect(
      service.createBooking(
        { branchId: ids.branch, courierId: otherCourier.id },
        actor([ids.branch]),
      ),
    ).rejects.toThrow("VALIDATION_COURIER_BRANCH");
    await db.booking.deleteMany({ where: { id: booking.id } });
    await db.courier.deleteMany({
      where: { id: { in: [courier.id, otherCourier.id] } },
    });
  });

  it("saves the 2026-12-16 booking form: pricing type, fees, discount, PPN, Asal Pickup and Marketing", async () => {
    const district = await db.district.create({
      data: { name: `${tag} Kec`, status: "ACTIVE" },
    });
    const marketing = await db.marketingPerson.create({
      data: {
        name: `${tag} marketing`,
        address: "-",
        nationalIdNumber: "3",
        phone: "3",
        branchId: ids.branch,
      },
    });
    const foreignMarketing = await db.marketingPerson.create({
      data: {
        name: `${tag} marketing lain`,
        address: "-",
        nationalIdNumber: "4",
        phone: "4",
        branchId: ids.other,
      },
    });
    const made: number[] = [];
    try {
      // Harga/Koli: 3 koli x 20.000 + 5.000 + 2.000 + 1.000 = 68.000,
      // - 10% = 61.200, + PPN 11% = 67.932.
      const koli = await service.createBooking(
        {
          branchId: ids.branch,
          autoBookingNo: true,
          pricingType: "KOLI",
          koli: 3,
          kilo: "2",
          pricePerKg: "20000",
          otherFee: "5000",
          packingFee: "2000",
          pickupFee: "1000",
          discountPercent: "10",
          ppnPercent: "11",
          insured: true,
          leadTime: "2-3",
          pickupDistrictId: district.id,
          marketingPersonId: marketing.id,
        },
        actor([ids.branch]),
      );
      made.push(koli.id);
      expect(koli).toMatchObject({
        pricingType: "KOLI",
        insured: true,
        leadTime: "2-3",
        pickupDistrictId: district.id,
        pickupOrigin: district.name,
        marketingPersonId: marketing.id,
      });
      expect(koli.otherFee?.toString()).toBe("5000");
      expect(koli.discountPercent?.toString()).toBe("10");
      expect(koli.biaya?.toString()).toBe("67932");
      // Trucking: one flat price, no Min KG.
      const truck = await service.createBooking(
        {
          branchId: ids.branch,
          autoBookingNo: true,
          pricingType: "TRUCKING",
          koli: 1,
          kilo: "900",
          pricePerKg: "1500000",
        },
        actor([ids.branch]),
      );
      made.push(truck.id);
      expect(truck.biaya?.toString()).toBe("1500000");
      expect(truck.insured).toBe(false);
      // Marketing of another branch is refused for a branch user.
      await expect(
        service.createBooking(
          { branchId: ids.branch, marketingPersonId: foreignMarketing.id },
          actor([ids.branch]),
        ),
      ).rejects.toThrow("VALIDATION_MASTER_NOT_FOUND");
    } finally {
      await db.booking.deleteMany({ where: { id: { in: made } } });
      await db.marketingPerson.deleteMany({
        where: { id: { in: [marketing.id, foreignMarketing.id] } },
      });
      await db.district.deleteMany({ where: { id: district.id } });
    }
  });

  it("prices with the Dimensi Terberat (sum of per-koli max) within sane bounds", async () => {
    const base = {
      originBranchId: ids.branch,
      kilo: "7",
      volume: "51",
      koli: 2,
      pricingType: "KG" as const,
      pricePerKg: "1000",
      transportModeId: ids.mode,
      dimensionRows: [
        {
          length: "100",
          width: "50",
          height: "40",
          kilo: "5",
          packed: false,
        },
        {
          length: "20",
          width: "20",
          height: "10",
          kilo: "2",
          packed: true,
          packing: "0",
          note: "FAKE kayu",
        },
      ],
    };
    // Koli 1: volume 50 / berat 5, koli 2: volume 1 / berat 2 -> 50 + 2.
    const dims = await service.createTransaction(
      { ...base, awbNo: `${tag}-dim`, chargeableWeight: "52" },
      actor([ids.branch]),
    );
    ids.tx.push(dims.transaction.id);
    expect(dims.transaction.chargeableWeight?.toString()).toBe("52");
    expect(dims.transaction.biaya?.toString()).toBe("52000");
    // The Dimensi popup rows, Keterangan included, are kept on the AWB.
    expect(
      (
        await db.transaction.findUniqueOrThrow({
          where: { id: dims.transaction.id },
          select: { dimensionRows: true },
        })
      ).dimensionRows,
    ).toEqual([
      expect.objectContaining({ length: "100", packed: false, note: null }),
      expect.objectContaining({
        length: "20",
        packed: true,
        packing: "0",
        note: "FAKE kayu",
      }),
    ]);
    // Client summaries are ignored; the server recalculates from each koli.
    for (const claimed of ["50", "59"]) {
      const recalculated = await service.createTransaction(
        { ...base, awbNo: `${tag}-dim-${claimed}`, chargeableWeight: claimed },
        actor([ids.branch]),
      );
      ids.tx.push(recalculated.transaction.id);
      expect(recalculated.transaction.chargeableWeight?.toString()).toBe("52");
      expect(recalculated.transaction.kilo?.toString()).toBe("7");
      expect(recalculated.transaction.volume?.toString()).toBe("51");
    }
    await expect(
      service.createTransaction(
        {
          ...base,
          awbNo: `${tag}-dim-no-source`,
          dimensionRows: undefined,
          chargeableWeight: "10",
        },
        actor([ids.branch]),
      ),
    ).rejects.toThrow("Berat terberat harus dihitung dari dimensi per koli.");
  });
});
