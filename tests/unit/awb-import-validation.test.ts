import { beforeEach, describe, expect, it, vi } from "vitest";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/db";
import {
  AWB_COLUMNS,
  columnLetter,
  importAwbs,
  parseAwbFile,
} from "../../src/features/bookings/server/awb-import";
import { createTransaction } from "../../src/features/bookings/server/service";

// Validation only: the database and the save service are mocked.
// Masters behave like the database: only listed ids exist.
vi.mock("@/lib/db", () => {
  const table = (rows: { id: number; divider?: string }[]) => ({
    findMany: vi.fn(async ({ where }: { where: { id: { in: number[] } } }) =>
      rows.filter((r) => where.id.in.includes(r.id)),
    ),
  });
  return {
    prisma: {
      $transaction: vi.fn(async (work: (tx: unknown) => unknown) =>
        work({ $queryRaw: async () => [{ ok: true }] }),
      ),
      branch: table([{ id: 1 }, { id: 2 }, { id: 9 }]),
      customer: table([]),
      courier: table([{ id: 5 }]),
      transportMode: table([
        { id: 1, divider: "4000" },
        { id: 9100001, divider: "FAKE-UNITS-TBD" },
      ]),
      deliveryService: table([{ id: 3 }]),
      goodsType: table([{ id: 1 }]),
      costType: table([{ id: 1 }]),
      transaction: { findMany: vi.fn(async () => []) },
    },
  };
});
vi.mock(
  "../../src/features/bookings/server/service",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../src/features/bookings/server/service")
    >()),
    createTransaction: vi.fn(async () => ({ created: true })),
  }),
);
vi.mock("@/features/identity/server/access", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/identity/server/access")
  >()),
  assertPermission: vi.fn(),
}));

const actor = {
  id: 1,
  status: "ACTIVE",
  group: {
    id: 1,
    name: "Operator",
    status: "ACTIVE",
    deletedAt: null,
    permissions: [],
  },
  branchIds: [1, 2],
} as unknown as Parameters<typeof importAwbs>[0];

const row = (values: Record<number, unknown>) =>
  AWB_COLUMNS.map((_, i) => values[i] ?? "");
const file = (rows: unknown[][]) => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([["", "Pickup BY"], [...AWB_COLUMNS], ...rows]),
    "Sheet1",
  );
  return new Uint8Array(XLSX.write(book, { type: "buffer", bookType: "xlsx" }));
};
// A complete row that passes every check.
const good = (awbNo: string) => ({
  0: awbNo,
  2: "2026-11-01",
  6: 1,
  8: 2,
  14: 3,
  12: 1,
  17: 1,
  19: 5,
  20: "Pengirim",
  24: "Penerima",
  25: "Alamat penerima",
  26: "0800000001",
  36: 1,
  38: awbNo,
  40: 10,
  41: 10,
  42: 10,
  43: 1,
});

beforeEach(() => {
  vi.mocked(createTransaction).mockClear();
  vi.mocked(prisma.$transaction).mockClear();
});

describe("columnLetter", () => {
  it("names Excel columns past Z", () => {
    expect(columnLetter(0)).toBe("A");
    expect(columnLetter(25)).toBe("Z");
    expect(columnLetter(26)).toBe("AA");
    expect(columnLetter(35)).toBe("AJ");
  });
});

describe("importAwbs all-or-nothing", () => {
  it("saves every row when the file is valid", async () => {
    const result = await importAwbs(
      actor,
      file([row(good("FAKE001")), row(good("FAKE002"))]),
    );
    expect(result.issues).toEqual([]);
    expect(result.created).toBe(2);
    expect(createTransaction).toHaveBeenCalledTimes(2);
  });

  it("saves nothing when one row has a branch outside the actor's access", async () => {
    const result = await importAwbs(
      actor,
      file([
        row(good("FAKE001")),
        row({ ...good("FAKE002"), 6: 9 }),
        row(good("FAKE003")),
      ]),
    );
    expect(createTransaction).not.toHaveBeenCalled();
    expect(result.created).toBe(0);
    expect(result.issues).toEqual([
      {
        line: 4,
        column: "G",
        header: "Origin Code",
        message: "Cabang ini di luar hak akses Anda.",
      },
    ]);
  });

  it("saves a row whose destination is another active branch, like the provider app", async () => {
    // Branch 9 exists but is not one of the actor's branches (1, 2).
    const result = await importAwbs(
      actor,
      file([row({ ...good("FAKE001"), 8: 9 })]),
    );
    expect(result.issues).toEqual([]);
    expect(result.created).toBe(1);
    expect(createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ originBranchId: 1, destinationBranchId: 9 }),
      actor,
      expect.anything(),
    );
    // Branch codes are looked up among active, not deleted branches only.
    expect(prisma.branch.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ deletedAt: null, status: "ACTIVE" }),
      }),
    );
  });

  it("reports every bad row and column, not only the first", async () => {
    const result = await importAwbs(
      actor,
      file([
        row({ ...good("FAKE001"), 20: "" }),
        row({ ...good("FAKE002"), 19: 0 }),
      ]),
    );
    expect(createTransaction).not.toHaveBeenCalled();
    expect(result.issues.map((i) => `${i.line}${i.column}`)).toEqual([
      "3U",
      "4T",
    ]);
  });

  it("flags a Customer Code that does not exist", async () => {
    const result = await importAwbs(
      actor,
      file([row({ ...good("FAKE001"), 10: 77 })]),
    );
    expect(createTransaction).not.toHaveBeenCalled();
    expect(result.issues).toEqual([
      expect.objectContaining({
        line: 3,
        column: "K",
        header: "Customer Code",
      }),
    ]);
  });

  it("flags a Connote number already stored in the database", async () => {
    vi.mocked(prisma.transaction.findMany).mockResolvedValueOnce([
      { awbNo: "FAKE001" },
    ] as never);
    const result = await importAwbs(actor, file([row(good("FAKE001"))]));
    expect(createTransaction).not.toHaveBeenCalled();
    expect(result.issues).toEqual([
      expect.objectContaining({
        line: 3,
        column: "A",
        message: "Connote No. FAKE001 sudah dipakai.",
      }),
    ]);
  });

  it("flags a Moda without a numeric divider at the save-time check", async () => {
    const result = await importAwbs(
      actor,
      file([row({ ...good("FAKE001"), 12: 9100001 })]),
    );
    expect(createTransaction).not.toHaveBeenCalled();
    expect(result.issues).toEqual([
      expect.objectContaining({ line: 3, column: "M", header: "Moda Code" }),
    ]);
  });

  it("flags a Koli that does not match the dimension rows", async () => {
    const result = await importAwbs(
      actor,
      file([row({ ...good("FAKE001"), 17: 2 })]),
    );
    expect(createTransaction).not.toHaveBeenCalled();
    expect(result.issues).toEqual([
      expect.objectContaining({ line: 3, column: "R", header: "Koli" }),
    ]);
  });

  it("rolls back the whole file when one row fails while saving", async () => {
    vi.mocked(createTransaction)
      .mockResolvedValueOnce({ created: true } as never)
      .mockRejectedValueOnce(new Error("VALIDATION_MASTER_NOT_FOUND"));
    const result = await importAwbs(
      actor,
      file([row(good("FAKE001")), row(good("FAKE002")), row(good("FAKE003"))]),
    );
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(result.created).toBe(0);
    expect(result.issues).toEqual([
      expect.objectContaining({
        line: 4,
        message: expect.stringContaining("Semua baris dibatalkan"),
      }),
    ]);
  });

  it("flags codes that are not in the master data, before saving", async () => {
    const result = await importAwbs(
      actor,
      file([row({ ...good("FAKE001"), 6: 999999, 14: 77, 4: 88, 36: 66 })]),
    );
    expect(createTransaction).not.toHaveBeenCalled();
    expect(result.issues.map((i) => [i.column, i.message])).toEqual([
      ["E", "Kode kurir tidak ditemukan atau di luar cabang Anda."],
      ["G", "Kode cabang tidak aktif atau tidak ditemukan."],
      ["O", "Kode service tidak ditemukan atau tidak aktif."],
      ["AK", "Kode jenis pembayaran tidak ditemukan atau tidak aktif."],
    ]);
  });

  it("flags an unknown branch code for an administrator too", async () => {
    const admin = {
      ...(actor as object),
      group: {
        id: 2,
        name: "Admin",
        status: "ACTIVE",
        deletedAt: null,
        permissions: [{ resource: "system_admin", action: "manage" }],
      },
    } as unknown as Parameters<typeof importAwbs>[0];
    const result = await importAwbs(
      admin,
      file([row({ ...good("FAKE001"), 8: 999999 })]),
    );
    expect(createTransaction).not.toHaveBeenCalled();
    expect(result.issues).toEqual([
      expect.objectContaining({
        column: "I",
        message: "Kode cabang tidak aktif atau tidak ditemukan.",
      }),
    ]);
  });

  it("names repeated headers by their group", async () => {
    const result = await importAwbs(
      actor,
      file([row({ ...good("FAKE001"), 20: "", 24: "" })]),
    );
    expect(result.issues.map((i) => i.header)).toEqual([
      "Pengirim: Name",
      "Penerima: Name",
    ]);
  });

  it("refuses a second import from the same account while one is saving", async () => {
    vi.mocked(prisma.$transaction).mockImplementationOnce((async (
      work: (tx: unknown) => unknown,
    ) => work({ $queryRaw: async () => [{ ok: false }] })) as never);
    await expect(
      importAwbs(actor, file([row(good("FAKE001"))])),
    ).rejects.toThrow("Import lain dari akun Anda masih diproses");
    expect(createTransaction).not.toHaveBeenCalled();
  });

  it("saves at most three files at the same time and queues the rest", async () => {
    let inFlight = 0;
    let peak = 0;
    vi.mocked(prisma.$transaction).mockImplementation((async (
      work: (tx: unknown) => unknown,
    ) => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      try {
        await new Promise((r) => setTimeout(r, 20));
        return await work({ $queryRaw: async () => [{ ok: true }] });
      } finally {
        inFlight--;
      }
    }) as never);
    const results = await Promise.all(
      Array.from({ length: 7 }, (_, i) =>
        importAwbs(actor, file([row(good(`FAKEQ${i}`))])),
      ),
    );
    expect(peak).toBe(3);
    expect(results.map((r) => r.created)).toEqual([1, 1, 1, 1, 1, 1, 1]);
    vi.mocked(prisma.$transaction).mockReset();
    vi.mocked(prisma.$transaction).mockImplementation((async (
      work: (tx: unknown) => unknown,
    ) => work({ $queryRaw: async () => [{ ok: true }] })) as never);
  });
});

describe("upload limits", () => {
  it("rejects a file that is not Excel", () => {
    expect(() =>
      parseAwbFile(new TextEncoder().encode("Connote No.,DO / Reff\n")),
    ).toThrow("File bukan Excel");
  });

  it("rejects a sheet longer than the row cap instead of cutting it", () => {
    const rows = Array.from({ length: 5001 }, () => row({ 38: "X" }));
    expect(() => parseAwbFile(file(rows))).toThrow("File terlalu panjang");
  });
});
