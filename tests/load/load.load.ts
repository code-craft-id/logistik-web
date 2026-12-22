/**
 * Load test: times real service functions against the local development
 * database after scripts/load-test/seed.sql. Not part of `npm test`.
 * Run: npm run test:load   (writes LOAD_RESULT, default /tmp/load-result.json)
 */
import { writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { localDatabaseUrl } from "../../prisma/local-database.mjs";
import type { AccessActor } from "../../src/features/identity/permissions";

// Refuses anything but the guarded local logistik_web database.
localDatabaseUrl(process.env.DATABASE_URL, { purpose: "seed" });

const admin: AccessActor = {
  id: 0,
  status: "ACTIVE",
  branchIds: [],
  group: {
    id: 0,
    name: "LOAD ADMIN",
    status: "ACTIVE",
    deletedAt: null,
    permissions: [{ resource: "system_admin", action: "manage" }],
  },
};
let branchUser: AccessActor;
const current = { actor: admin };
vi.mock("@/features/identity/server/context", () => ({
  currentIdentity: async () => ({ actor: current.actor }),
}));
vi.mock("@/lib/auth/session", () => ({
  getUserBranchScope: async () => current.actor.branchIds,
}));

type Stat = {
  name: string;
  runs: number;
  medianMs: number;
  maxMs: number;
  note?: string;
};
const results: Stat[] = [];
const RUNS = Number(process.env.LOAD_RUNS ?? 5);

async function time<T>(
  name: string,
  fn: () => Promise<T>,
  note?: (r: T) => string,
) {
  let last: T | undefined;
  await fn(); // warm-up (plans, connection pool)
  const ms: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const t = performance.now();
    last = await fn();
    ms.push(performance.now() - t);
  }
  ms.sort((a, b) => a - b);
  const stat = {
    name,
    runs: RUNS,
    medianMs: Math.round(ms[Math.floor(ms.length / 2)]),
    maxMs: Math.round(ms[ms.length - 1]),
    ...(note && last !== undefined ? { note: note(last) } : {}),
  };
  results.push(stat);
  console.log(JSON.stringify(stat));
  return last as T;
}
async function attempt<T>(fn: () => Promise<T>) {
  try {
    return { ok: true as const, value: await fn() };
  } catch (error) {
    return { ok: false as const, error: (error as Error).message };
  }
}

const db = async () => (await import("../../src/lib/db")).prisma;
let ltBranches: number[] = [];
let userId = 0;
let month = 0;
let year = 0;

beforeAll(async () => {
  const prisma = await db();
  ltBranches = (
    await prisma.branch.findMany({
      where: { code: { startsWith: "LT" } },
      select: { id: true },
      orderBy: { id: "asc" },
    })
  ).map((b) => b.id);
  expect(ltBranches.length).toBeGreaterThan(0);
  const admins = await prisma.user.findFirst({
    where: { username: "dev3_admin" },
    select: { id: true },
  });
  userId = admins?.id ?? 0;
  branchUser = {
    ...admin,
    id: userId,
    branchIds: [ltBranches[0]],
    group: {
      id: 0,
      status: "ACTIVE",
      deletedAt: null,
      name: "LOAD BRANCH",
      permissions: [
        "transaction:view",
        "transaction:update",
        "transaction:create",
        "transaction_report:view",
        "transaction_report:export",
        "booking:view",
        "manifest:view",
        "manifest:update",
        "manifest_report:view",
        "payment:view",
        "invoice:view",
      ].map((p) => {
        const [resource, action] = p.split(":");
        return { resource, action };
      }),
    },
  };
  const now = new Date(Date.now() + 7 * 3_600_000);
  month = now.getUTCMonth() + 1;
  year = now.getUTCFullYear();
});

afterAll(() => {
  writeFileSync(
    process.env.LOAD_RESULT ?? "/tmp/load-result.json",
    `${JSON.stringify(results, null, 2)}\n`,
  );
});

describe("load", () => {
  it("Status Pengantaran", async () => {
    const { listShipmentStatus } = await import(
      "../../src/features/shipments/server/status-list"
    );
    for (const [who, actor] of [
      ["admin", admin],
      ["cabang", () => branchUser],
    ] as const) {
      const a = typeof actor === "function" ? actor() : actor;
      await time(
        `Status Pengantaran ${who}, halaman 1`,
        () => listShipmentStatus(a, { page: 1 }),
        (r) => `${r.total} AWB`,
      );
      await time(
        `Status Pengantaran ${who}, cari nama penerima`,
        () => listShipmentStatus(a, { search: "Penerima 1a", page: 1 }),
        (r) => `${r.total} AWB`,
      );
      await time(
        `Status Pengantaran ${who}, cari nomor AWB`,
        () => listShipmentStatus(a, { search: "LT0000123", page: 1 }),
        (r) => `${r.total} AWB`,
      );
      await time(`Status Pengantaran ${who}, halaman 200`, () =>
        listShipmentStatus(a, { page: 200 }),
      );
      // Widest range the page allows, to compare with the old unbounded search.
      const yearAgo = new Date(Date.now() + 7 * 3_600_000 - 365 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      await time(
        `Status Pengantaran ${who}, cari nama penerima, 1 tahun`,
        () =>
          listShipmentStatus(a, {
            search: "Penerima 1a",
            from: yearAgo,
            page: 1,
          } as never),
        (r) => `${r.total} AWB`,
      );
    }
  });

  it("Daftar AWB, Booking, form AWB", async () => {
    const {
      listTransactions,
      listBookings,
      transactionFormOptions,
      searchCustomerOptions,
    } = await import("../../src/features/bookings/server/queries");
    current.actor = admin;
    await time("Daftar AWB admin", () => listTransactions({ limit: 50 }));
    await time("Daftar AWB admin, cari", () =>
      listTransactions({ limit: 50, search: "LT00001" }),
    );
    await time(
      "Daftar Booking admin, halaman 1",
      () => listBookings({}),
      (r) => `${r.rows.length} baris tampil dari ${r.total}`,
    );
    await time(
      "Daftar Booking admin, cari",
      () => listBookings({ search: "Penerima a1" }),
      (r) => `${r.total} booking`,
    );
    await time(
      "Form Entry AWB (pilihan)",
      () => transactionFormOptions(admin),
      (r) => `${r.customers.length} customer dimuat`,
    );
    await time(
      "Cari customer (pilihan async)",
      () => searchCustomerOptions(admin, { search: "LT CUSTOMER 0299" }),
      (r) => `${r.rows.length} customer per halaman`,
    );
  });

  it("Dashboard dan laporan", async () => {
    const prisma = await db();
    const { createOperationalReportService } = await import(
      "../../src/features/reports/operational/server/service"
    );
    const operational = createOperationalReportService(prisma, async () => ({
      ...admin,
      id: userId,
    }));
    await time("Dashboard admin", () => operational.read("dashboard", {}));

    const { createAwbStatusReportService } = await import(
      "../../src/features/reports/awb-status/server/service"
    );
    const awb = createAwbStatusReportService(prisma, async () => ({
      ...admin,
      id: userId,
    }));
    const today = new Date(Date.now() + 7 * 3_600_000)
      .toISOString()
      .slice(0, 10);
    const monthStart = `${today.slice(0, 8)}01`;
    await time(
      "Laporan Semua Status (bulan ini)",
      () => awb.read("all-status", { startDate: monthStart, endDate: today }),
      (r) => `${r.total} AWB`,
    );

    const { agingReport } = await import(
      "../../src/features/reports/aging/server/aging"
    );
    const aging = await attempt(() =>
      time(
        "Laporan Aging AR (semua customer)",
        () => agingReport(admin, { month, year }),
        (r) => `${r.items.length} invoice`,
      ),
    );
    if (!aging.ok)
      results.push({
        name: "Laporan Aging AR (semua customer)",
        runs: 0,
        medianMs: 0,
        maxMs: 0,
        note: aging.error,
      });
    const { codReport } = await import("../../src/features/modul/server/cod");
    await time(
      "Report COD (bulan ini)",
      () => codReport(admin, { month, year }),
      (r) => `${r.rows.length} AWB`,
    );
    const { manifestRecap } = await import(
      "../../src/features/reports/manifest-recap/server/manifest-recap"
    );
    await time(
      "Rekap Manifest (bulan ini)",
      () => manifestRecap(admin, { month, year, branchId: "" }),
      (r) => `${r.rows.length} manifest`,
    );
    const { simpleReports } = await import(
      "../../src/features/reports/simple/definitions"
    );
    const { parseFilters } = await import(
      "../../src/features/reports/simple/framework"
    );
    const parsed = parseFilters({}, [], true);
    if (!parsed.ok) throw new Error(parsed.message);
    await time(
      "Gross Profit / Manifest (bulan ini)",
      () =>
        prisma.$transaction((tx) =>
          simpleReports["gross-profit"].run(admin, parsed.filters, tx),
        ),
      (r) => `${r.rows.length} baris${r.truncated ? " (terpotong)" : ""}`,
    );
  });

  it("Scan koli manifest", async () => {
    const prisma = await db();
    const { manifestScanView } = await import(
      "../../src/features/shipments/server/manifest-scan"
    );
    const m = await prisma.manifest.findFirst({
      where: { manifestNo: { startsWith: "LTM-" } },
      orderBy: { id: "desc" },
      select: { id: true },
    });
    if (!m) return;
    await time("Halaman scan manifest (inbound)", () =>
      manifestScanView(admin, m.id, "INBOUND" as never),
    );
  });

  it("Buat AWB bersamaan", async () => {
    const { createTransaction } = await import(
      "../../src/features/bookings/server/service"
    );
    const prisma = await db();
    const users = Number(process.env.LOAD_USERS ?? 20);
    const each = Number(process.env.LOAD_EACH ?? 10);
    const [origin, destination] = ltBranches;
    const actor = { ...branchUser, branchIds: [origin] };
    const started = performance.now();
    const latencies: number[] = [];
    const errors: string[] = [];
    const ids: number[] = [];
    await Promise.all(
      Array.from({ length: users }, async (_, u) => {
        for (let i = 0; i < each; i++) {
          const t = performance.now();
          try {
            const r = await createTransaction(
              {
                originBranchId: origin,
                destinationBranchId: destination,
                senderName: `Load ${u}`,
                receiverName: `Load ${i}`,
                doNo: "LOADTEST-CREATE",
                autoAwb: true,
                koli: 1,
                kilo: "1",
                biaya: "10000",
              } as never,
              actor,
            );
            ids.push(r.transaction.id);
          } catch (error) {
            errors.push((error as Error).message);
          }
          latencies.push(performance.now() - t);
        }
      }),
    );
    const total = performance.now() - started;
    latencies.sort((a, b) => a - b);
    const awbs = await prisma.transaction.findMany({
      where: { id: { in: ids } },
      select: { awbNo: true },
    });
    const distinct = new Set(awbs.map((a) => a.awbNo)).size;
    const stat = {
      name: `Buat AWB: ${users} pengguna bersamaan x ${each}`,
      runs: latencies.length,
      medianMs: Math.round(latencies[Math.floor(latencies.length / 2)]),
      maxMs: Math.round(latencies[latencies.length - 1]),
      note: `${ids.length} berhasil, ${errors.length} gagal, ${distinct} nomor AWB unik, ${Math.round((ids.length / total) * 1000)} AWB/detik${errors.length ? `; galat: ${[...new Set(errors)].slice(0, 3).join(" | ")}` : ""}`,
    };
    results.push(stat);
    console.log(JSON.stringify(stat));
    expect(distinct).toBe(ids.length);
  });

  it("Pengguna bersamaan membuka Status Pengantaran", async () => {
    const { listShipmentStatus } = await import(
      "../../src/features/shipments/server/status-list"
    );
    const users = Number(process.env.LOAD_USERS ?? 20);
    const latencies: number[] = [];
    const started = performance.now();
    await Promise.all(
      Array.from({ length: users }, async (_, u) => {
        const actor = {
          ...branchUser,
          branchIds: [ltBranches[u % ltBranches.length]],
        };
        for (let i = 0; i < 3; i++) {
          const t = performance.now();
          await listShipmentStatus(actor, {
            page: 1 + i,
            search: i === 2 ? "Penerima" : "",
          });
          latencies.push(performance.now() - t);
        }
      }),
    );
    latencies.sort((a, b) => a - b);
    const stat = {
      name: `Status Pengantaran: ${users} pengguna cabang bersamaan x 3`,
      runs: latencies.length,
      medianMs: Math.round(latencies[Math.floor(latencies.length / 2)]),
      maxMs: Math.round(latencies[latencies.length - 1]),
      note: `selesai dalam ${Math.round(performance.now() - started)} ms`,
    };
    results.push(stat);
    console.log(JSON.stringify(stat));
  });
});
