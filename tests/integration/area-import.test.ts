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
const ids = { user: 0, regA: 0, regB: 0, regOff: 0, postal: 0, postalOff: 0 };
let lib: typeof import("../../src/features/imports/server/areas");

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
      ...["district", "village"].flatMap((resource) =>
        ["view", "create", "update"].map((action) => ({ resource, action })),
      ),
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
  lib = await import("../../src/features/imports/server/areas");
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
  ids.postal = (await db.postalCode.create({ data: { code: "99996" } })).id;
  ids.postalOff = (
    await db.postalCode.create({ data: { code: "99995", status: "INACTIVE" } })
  ).id;
});

afterAll(async () => {
  await db.identityAuditEvent.deleteMany({ where: { actorId: ids.user } });
  await db.village.deleteMany({ where: { name: { contains: tag } } });
  await db.district.deleteMany({ where: { name: { contains: tag } } });
  await db.postalCode.deleteMany({
    where: { id: { in: [ids.postal, ids.postalOff] } },
  });
  await db.regency.deleteMany({ where: { name: { contains: tag } } });
  await db.user.deleteMany({ where: { id: ids.user } });
  await db.$disconnect();
});

describe("Kecamatan and Kelurahan import", () => {
  it("matches names inside their parent, adds the rest, links postal codes", async () => {
    const old = await db.district.create({
      data: { name: `${tag} Sama`, regencyId: ids.regA },
    });
    expect(
      await lib.importAreas(
        "district",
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
    const other = await db.district.findFirstOrThrow({
      where: { regencyId: ids.regB, name: `${tag} Sama` },
    });
    expect(
      await lib.importAreas(
        "village",
        actor(true),
        file([
          lib.VILLAGE_COLUMNS,
          [1, `${tag} Desa`, other.id, "99996", ""],
          [2, `${tag} Desa Dua`, other.id, "", "N"],
        ]),
      ),
    ).toBe("2 kelurahan dibuat, 0 diperbarui.");
    expect(
      await db.village.findFirst({
        where: { name: `${tag} Desa` },
        select: { districtId: true, postalCodeId: true, status: true },
      }),
    ).toEqual({
      districtId: other.id,
      postalCodeId: ids.postal,
      status: "ACTIVE",
    });
    // Empty Kode Pos keeps the stored one.
    await lib.importAreas(
      "village",
      actor(true),
      file([lib.VILLAGE_COLUMNS, [1, `${tag} desa`, other.id, "", "N"]]),
    );
    expect(
      await db.village.findFirst({
        where: { name: `${tag} desa` },
        select: { postalCodeId: true, status: true },
      }),
    ).toEqual({ postalCodeId: ids.postal, status: "INACTIVE" });
    expect(
      await db.identityAuditEvent.count({ where: { actorId: ids.user } }),
    ).toBe(5);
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
        lib.importAreas(
          "district",
          actor(true),
          file([lib.DISTRICT_COLUMNS, ...(rows as unknown as unknown[][])]),
        ),
      ).rejects.toThrow(message);
    expect(
      await db.district.count({ where: { name: { startsWith: tag } } }),
    ).toBe(before);
    const district = await db.district.findFirstOrThrow({
      where: { regencyId: ids.regB },
    });
    await expect(
      lib.importAreas(
        "village",
        actor(true),
        file([lib.VILLAGE_COLUMNS, [1, `${tag} Y`, district.id, "99995", "Y"]]),
      ),
    ).rejects.toThrow("Kode Pos 99995 belum ada atau tidak aktif");
  });

  it("is for administrators only, templates included", async () => {
    await expect(
      lib.importAreas(
        "district",
        actor(false),
        file([lib.DISTRICT_COLUMNS, [1, `${tag} Z`, ids.regA, "Y"]]),
      ),
    ).rejects.toMatchObject({ status: 403 });
    await expect(lib.villageTemplate(actor(false))).rejects.toMatchObject({
      status: 403,
    });
    for (const [make, columns] of [
      [lib.districtTemplate, lib.DISTRICT_COLUMNS],
      [lib.villageTemplate, lib.VILLAGE_COLUMNS],
    ] as const) {
      const book = XLSX.read(await make(actor(true)));
      expect(book.SheetNames.slice(0, 3)).toEqual([
        "Data",
        "Petunjuk",
        "Keterangan",
      ]);
      const [header, ...rest] = XLSX.utils.sheet_to_json<unknown[]>(
        book.Sheets.Data,
        { header: 1 },
      );
      expect(header).toEqual(columns);
      expect(rest).toEqual([]);
    }
  });
});
