import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import type { AccessActor } from "../../src/features/identity/permissions";
import { PrismaClient } from "../../src/lib/db/generated/client";
import { testDatabaseUrl } from "../support/test-database-url";

const url = testDatabaseUrl(
  process.env.TEST_DATABASE_URL,
  process.env.DATABASE_URL,
);
process.env.DATABASE_URL = url;
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url }),
});
const tag = `RI${randomUUID().slice(0, 8)}`;
const ids = { company: 0, office: 0, branch: 0, closed: 0, user: 0 };
let lib: typeof import("../../src/features/imports/server/regencies");

const actor = (admin: boolean): AccessActor => ({
  id: ids.user,
  status: "ACTIVE",
  branchIds: [ids.branch],
  group: {
    id: 1,
    name: "FAKE",
    status: "ACTIVE",
    deletedAt: null,
    permissions: [
      ...["view", "create", "update"].map((action) => ({
        resource: "regency",
        action,
      })),
      ...(admin ? [{ resource: "system_admin", action: "manage" }] : []),
    ],
  },
});
const file = (rows: unknown[][]) => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), "Data");
  return XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
};

beforeAll(async () => {
  lib = await import("../../src/features/imports/server/regencies");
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
      data: { officeId: ids.office, name: tag, code: tag, status: "ACTIVE" },
    })
  ).id;
  ids.closed = (
    await db.branch.create({
      data: {
        officeId: ids.office,
        name: `${tag}x`,
        code: `${tag}x`,
        status: "INACTIVE",
      },
    })
  ).id;
  ids.user = (
    await db.user.create({
      data: { name: "FAKE regency import", email: `${tag}@example.invalid` },
    })
  ).id;
});

afterAll(async () => {
  await db.identityAuditEvent.deleteMany({ where: { actorId: ids.user } });
  await db.regency.deleteMany({ where: { name: { contains: tag } } });
  await db.user.deleteMany({ where: { id: ids.user } });
  await db.branch.deleteMany({ where: { officeId: ids.office } });
  await db.office.deleteMany({ where: { id: ids.office } });
  await db.company.deleteMany({ where: { id: ids.company } });
  await db.$disconnect();
});

describe("Kabupaten import", () => {
  it("adds new names, updates existing ones and audits each row", async () => {
    const old = await db.regency.create({ data: { name: `${tag} Lama` } });
    const message = await lib.importRegencies(
      actor(true),
      file([
        lib.REGENCY_COLUMNS,
        [1, `${tag} Baru`, `${ids.branch} - ${tag}`, "Y"],
        [2, `${tag} lama`, ids.branch, "N"],
      ]),
    );
    expect(message).toBe("1 kabupaten dibuat, 1 diperbarui.");
    expect(
      await db.regency.findUnique({
        where: { id: old.id },
        select: { name: true, status: true, branchId: true },
      }),
    ).toEqual({
      name: `${tag} lama`,
      status: "INACTIVE",
      branchId: ids.branch,
    });
    const added = await db.regency.findFirst({
      where: { name: `${tag} Baru` },
      select: { status: true, branchId: true, code: true },
    });
    expect(added).toEqual({
      status: "ACTIVE",
      branchId: ids.branch,
      code: null,
    });
    expect(
      await db.identityAuditEvent.count({ where: { actorId: ids.user } }),
    ).toBe(2);
  });

  it("refuses the whole file for one bad row", async () => {
    const before = await db.regency.count({
      where: { name: { startsWith: tag } },
    });
    for (const [rows, message] of [
      [
        [
          [1, `${tag} A`, "", "Y"],
          [1, `${tag} B`, "", "Y"],
        ],
        "Unique No 1 ganda",
      ],
      [
        [
          [1, `${tag} A`, "", "Y"],
          [2, `${tag} a`, "", "Y"],
        ],
        "ganda di file",
      ],
      [[[1, `${tag} A`, "", "X"]], "Status diisi Y atau N"],
      [[[1, `${tag} A`, ids.closed, "Y"]], "Branch Group tidak ditemukan"],
      [[[1, `${tag} A`, 999_999_999, "Y"]], "Branch Group tidak ditemukan"],
      [
        [
          [1, `${tag} A`, "", "Y"],
          [2, "", "", "Y"],
        ],
        "Nama Kabupaten wajib",
      ],
    ] as const)
      await expect(
        lib.importRegencies(
          actor(true),
          file([lib.REGENCY_COLUMNS, ...(rows as unknown as unknown[][])]),
        ),
      ).rejects.toThrow(message);
    expect(
      await db.regency.count({ where: { name: { startsWith: tag } } }),
    ).toBe(before);
  });

  it("matches a provider name without the Kabupaten / Kota prefix", async () => {
    const official = await db.regency.create({
      data: { name: `Kabupaten ${tag}Pre`, code: `${tag.slice(2, 8)}.1` },
    });
    await db.regency.createMany({
      data: [{ name: `Kabupaten ${tag}Dua` }, { name: `Kota ${tag}Dua` }],
    });
    expect(
      await lib.importRegencies(
        actor(true),
        file([lib.REGENCY_COLUMNS, [1, `${tag}pre`, ids.branch, "N"]]),
      ),
    ).toBe("0 kabupaten dibuat, 1 diperbarui.");
    // The official name stays; status and branch follow the file.
    expect(
      await db.regency.findUnique({
        where: { id: official.id },
        select: { name: true, status: true, branchId: true },
      }),
    ).toEqual({
      name: `Kabupaten ${tag}Pre`,
      status: "INACTIVE",
      branchId: ids.branch,
    });
    await expect(
      lib.importRegencies(
        actor(true),
        file([lib.REGENCY_COLUMNS, [1, `${tag}Dua`, "", "Y"]]),
      ),
    ).rejects.toThrow(
      `cocok dengan Kabupaten ${tag}Dua dan Kota ${tag}Dua; tulis nama lengkapnya`,
    );
    // A full name is exact, so the ambiguity does not apply.
    expect(
      await lib.importRegencies(
        actor(true),
        file([lib.REGENCY_COLUMNS, [1, `Kota ${tag}Dua`, "", "N"]]),
      ),
    ).toBe("0 kabupaten dibuat, 1 diperbarui.");
  });

  it("reads the provider file layout and the older LMS header", async () => {
    await db.regency.create({ data: { name: `Kabupaten ${tag}Lay` } });
    // Title row above the header and "Ket" notes beside the data, as the
    // provider template has them.
    expect(
      await lib.importRegencies(
        actor(true),
        file([
          ["Kabupaten"],
          [...lib.REGENCY_COLUMNS, "", "Ket:"],
          [1, `${tag}Lay`, ids.branch, "N", "", "1. Branch Group ..."],
          ["", "", "", "", "", "Contoh Pengisian"],
          ["", "", "", "", "", 1, "Gianyar", 1, "Y"],
        ]),
      ),
    ).toBe("0 kabupaten dibuat, 1 diperbarui.");
    expect(
      await lib.importRegencies(
        actor(true),
        file([
          ["Unique No", "Nama Kabupaten", "Branch Group", "Status"],
          [1, `${tag}Lay`, "", "Y"],
        ]),
      ),
    ).toBe("0 kabupaten dibuat, 1 diperbarui.");
    expect(
      await db.regency.findFirst({
        where: { name: `Kabupaten ${tag}Lay` },
        select: { status: true, branchId: true },
      }),
    ).toEqual({ status: "ACTIVE", branchId: ids.branch });
  });

  it("refuses a name that appears twice in the data", async () => {
    await db.regency.createMany({
      data: [{ name: `${tag} Kembar` }, { name: `${tag} kembar` }],
    });
    await expect(
      lib.importRegencies(
        actor(true),
        file([lib.REGENCY_COLUMNS, [1, `${tag} Kembar`, "", "Y"]]),
      ),
    ).rejects.toThrow("ada 2 kali di data");
  });

  it("is for administrators only, template included", async () => {
    await expect(
      lib.importRegencies(
        actor(false),
        file([lib.REGENCY_COLUMNS, [1, `${tag} X`, "", "Y"]]),
      ),
    ).rejects.toMatchObject({ status: 403 });
    await expect(lib.regencyTemplate(actor(false))).rejects.toMatchObject({
      status: 403,
    });
    const book = XLSX.read(await lib.regencyTemplate(actor(true)));
    expect(book.SheetNames.slice(0, 3)).toEqual([
      "Data",
      "Petunjuk",
      "Keterangan",
    ]);
    const [title, header, ...rest] = XLSX.utils.sheet_to_json<unknown[]>(
      book.Sheets.Data,
      { header: 1, blankrows: false },
    );
    // Provider layout: title row, header, notes beside the table only.
    expect(title).toEqual(["Kabupaten"]);
    expect(header?.slice(0, 4)).toEqual(lib.REGENCY_COLUMNS);
    for (const row of rest)
      expect((row as unknown[]).slice(0, 4).filter(Boolean)).toEqual([]);
    expect(
      JSON.stringify(XLSX.utils.sheet_to_json(book.Sheets.Petunjuk)),
    ).toContain(
      "Silakan kode nya mengikuti kode yang ada di menu master kantor cabang",
    );
  });
});
