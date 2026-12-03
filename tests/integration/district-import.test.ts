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
const tag = `AI${randomUUID().slice(0, 8)}`;
const ids = { user: 0, regA: 0, regB: 0, regOff: 0 };
let lib: typeof import("../../src/features/imports/server/districts");

const actor = (admin: boolean): AccessActor => ({
  id: ids.user,
  status: "ACTIVE",
  branchIds: [],
  group: {
    id: 1,
    name: "FAKE",
    status: "ACTIVE",
    deletedAt: null,
    permissions: [
      ...["view", "create", "update"].map((action) => ({
        resource: "district",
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
  lib = await import("../../src/features/imports/server/districts");
  ids.user = (
    await db.user.create({
      data: { name: "FAKE area import", email: `${tag}@example.invalid` },
    })
  ).id;
  ids.regA = (await db.regency.create({ data: { name: `${tag} Kab A` } })).id;
  ids.regB = (await db.regency.create({ data: { name: `${tag} Kab B` } })).id;
  ids.regOff = (
    await db.regency.create({
      data: { name: `${tag} Kab Off`, status: "INACTIVE" },
    })
  ).id;
});

afterAll(async () => {
  await db.identityAuditEvent.deleteMany({ where: { actorId: ids.user } });
  await db.district.deleteMany({ where: { name: { contains: tag } } });
  await db.regency.deleteMany({ where: { name: { contains: tag } } });
  await db.user.deleteMany({ where: { id: ids.user } });
  await db.$disconnect();
});

describe("Kecamatan import", () => {
  it("matches names inside their kabupaten and adds the rest", async () => {
    const old = await db.district.create({
      data: { name: `${tag} Sama`, regencyId: ids.regA },
    });
    expect(
      await lib.importDistricts(
        actor(true),
        file([
          lib.DISTRICT_COLUMNS,
          [1, `${tag} sama`, ids.regA, "N"],
          // Same name in another kabupaten is a different kecamatan.
          [2, `${tag} Sama`, `${ids.regB} - ${tag} Kab B`, "Y"],
        ]),
      ),
    ).toBe("1 kecamatan dibuat, 1 diperbarui.");
    expect(
      await db.district.findUnique({
        where: { id: old.id },
        select: { name: true, status: true, regencyId: true },
      }),
    ).toEqual({ name: `${tag} sama`, status: "INACTIVE", regencyId: ids.regA });
    expect(
      await db.identityAuditEvent.count({ where: { actorId: ids.user } }),
    ).toBe(2);
  });

  it("refuses the whole file for one bad row", async () => {
    const before = await db.district.count({
      where: { name: { startsWith: tag } },
    });
    for (const [rows, message] of [
      [[[1, `${tag} X`, "", "Y"]], "Kode Kabupaten wajib"],
      [[[1, `${tag} X`, ids.regOff, "Y"]], "Kode Kabupaten tidak ditemukan"],
      [
        [
          [1, `${tag} X`, ids.regA, "Y"],
          [2, `${tag} x`, ids.regA, "Y"],
        ],
        "ganda di file",
      ],
      [[[1, `${tag} X`, ids.regA, "Q"]], "Status diisi Y atau N"],
    ] as const)
      await expect(
        lib.importDistricts(
          actor(true),
          file([lib.DISTRICT_COLUMNS, ...(rows as unknown as unknown[][])]),
        ),
      ).rejects.toThrow(message);
    expect(
      await db.district.count({ where: { name: { startsWith: tag } } }),
    ).toBe(before);
  });

  it("is for administrators only, templates included", async () => {
    await expect(
      lib.importDistricts(
        actor(false),
        file([lib.DISTRICT_COLUMNS, [1, `${tag} Z`, ids.regA, "Y"]]),
      ),
    ).rejects.toMatchObject({ status: 403 });
    await expect(lib.districtTemplate(actor(false))).rejects.toMatchObject({
      status: 403,
    });
    const book = XLSX.read(await lib.districtTemplate(actor(true)));
    expect(book.SheetNames.slice(0, 3)).toEqual([
      "Data",
      "Petunjuk",
      "Keterangan",
    ]);
    const [header, ...rest] = XLSX.utils.sheet_to_json<unknown[]>(
      book.Sheets.Data,
      { header: 1 },
    );
    expect(header).toEqual(lib.DISTRICT_COLUMNS);
    expect(rest).toEqual([]);
  });
});
