import "server-only";

import {
  type AccessActor,
  isAdministrator,
} from "@/features/identity/permissions";
import {
  assertPermission,
  IdentityError,
} from "@/features/identity/server/access";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/db/generated/client";
import { master } from "@/lib/excel/guide-data";
import { cell, invalid, readRows, workbook } from "@/lib/excel/import-sheet";

/**
 * Template Import Kecamatan and Kelurahan (NEXT-STEPS-WILAYAH Langkah 3,
 * 2026-12-04). No provider template was observed for these levels, so they
 * follow the Kabupaten file (Unique No, name, parent code, Status Y/N) with
 * the parent required: kecamatan and kelurahan names repeat across Indonesia,
 * so a row is matched by name (case-insensitive) inside its parent only.
 * Parent codes are LMS ids. A kelurahan may name its postal code, which must
 * already exist in the Kode Pos tab. ASSUMPTION for the owner to confirm.
 */
export const DISTRICT_COLUMNS = [
  "Unique No",
  "Nama Kecamatan",
  "Kode Kabupaten",
  "Status",
];
export const VILLAGE_COLUMNS = [
  "Unique No",
  "Nama Kelurahan",
  "Kode Kecamatan",
  "Kode Pos",
  "Status",
];
type Level = "district" | "village";
const live = { deletedAt: null };
const active = { ...live, status: "ACTIVE" as const };
const words = {
  district: { one: "kecamatan", name: "Nama Kecamatan", parent: "Kabupaten" },
  village: { one: "kelurahan", name: "Nama Kelurahan", parent: "Kecamatan" },
};

export function parseAreaFile(level: Level, bytes: Uint8Array) {
  const columns = level === "district" ? DISTRICT_COLUMNS : VILLAGE_COLUMNS;
  const statusAt = columns.length - 1;
  const numbers = new Set<number>();
  const names = new Set<string>();
  return readRows(bytes, columns).map((r) => {
    const unique = r.required(r.whole(0), 0);
    if (numbers.has(unique)) r.bad(`Unique No ${unique} ganda di file.`);
    numbers.add(unique);
    const name = r.required(r.text(1, 100), 1);
    const parentId = r.required(r.whole(2), 2);
    const key = `${parentId}|${name.toUpperCase()}`;
    if (names.has(key))
      r.bad(
        `${columns[1]} ${name} ganda di file untuk ${columns[2]} yang sama.`,
      );
    names.add(key);
    const postal = level === "village" ? r.text(3, 10) : "";
    const flag = cell(r.raw[statusAt]).toUpperCase() || "Y";
    if (flag !== "Y" && flag !== "N") r.bad("Status diisi Y atau N.");
    return {
      line: r.line,
      name,
      parentId,
      postal,
      status: flag === "Y" ? ("ACTIVE" as const) : ("INACTIVE" as const),
    };
  });
}

/** Area data is shared: administrators with create rights only. */
function assertWriter(actor: AccessActor, level: Level) {
  assertPermission(actor, "create", level);
  if (!isAdministrator(actor))
    throw new IdentityError(
      "FORBIDDEN",
      403,
      "Data bersama memerlukan administrator.",
    );
}

async function children(
  tx: Prisma.TransactionClient,
  level: Level,
  parents: number[],
) {
  return level === "district"
    ? (
        await tx.district.findMany({
          where: { ...live, regencyId: { in: parents } },
          select: { id: true, name: true, regencyId: true },
        })
      ).map((row) => ({ id: row.id, name: row.name, parent: row.regencyId }))
    : (
        await tx.village.findMany({
          where: { ...live, districtId: { in: parents } },
          select: { id: true, name: true, districtId: true },
        })
      ).map((row) => ({ id: row.id, name: row.name, parent: row.districtId }));
}

export async function importAreas(
  level: Level,
  actor: AccessActor,
  bytes: Uint8Array,
) {
  assertWriter(actor, level);
  const rows = parseAreaFile(level, bytes);
  const word = words[level];
  return prisma.$transaction(
    async (tx) => {
      const parentIds = [...new Set(rows.map((r) => r.parentId))];
      const codes = [
        ...new Set(rows.flatMap((r) => (r.postal ? [r.postal] : []))),
      ];
      const [parents, existing, postals] = await Promise.all([
        level === "district"
          ? tx.regency.findMany({
              where: { ...active, id: { in: parentIds } },
              select: { id: true },
            })
          : tx.district.findMany({
              where: { ...active, id: { in: parentIds } },
              select: { id: true },
            }),
        children(tx, level, parentIds),
        tx.postalCode.findMany({
          where: { ...active, code: { in: codes } },
          orderBy: { id: "asc" },
          select: { id: true, code: true },
        }),
      ]);
      const known = new Set(parents.map((p) => p.id));
      const byKey = new Map<string, number[]>();
      for (const row of existing) {
        const key = `${row.parent}|${row.name.trim().toUpperCase()}`;
        byKey.set(key, [...(byKey.get(key) ?? []), row.id]);
      }
      // Postal codes are not unique: the oldest live row is the one used.
      const postalId = new Map<string, number>();
      for (const p of postals)
        if (!postalId.has(p.code)) postalId.set(p.code, p.id);
      let created = 0;
      for (const { line, name, parentId, postal, status } of rows) {
        const bad = (message: string) => invalid(`Baris ${line}: ${message}`);
        if (!known.has(parentId))
          bad(`Kode ${word.parent} tidak ditemukan atau tidak aktif.`);
        if (postal && !postalId.has(postal))
          bad(
            `Kode Pos ${postal} belum ada atau tidak aktif; tambahkan di tab Kode Pos.`,
          );
        const matches = byKey.get(`${parentId}|${name.toUpperCase()}`) ?? [];
        if (matches.length > 1)
          bad(
            `${word.name} ${name} ada ${matches.length} kali di ${word.parent} ini.`,
          );
        const postalCodeId = postal ? postalId.get(postal) : undefined;
        let id: number;
        if (matches.length === 1) {
          assertPermission(actor, "update", level);
          id = matches[0];
          const data = {
            name,
            status,
            ...(postalCodeId ? { postalCodeId } : {}),
          };
          if (level === "district")
            await tx.district.update({ where: { id }, data: { name, status } });
          else await tx.village.update({ where: { id }, data });
        } else {
          id =
            level === "district"
              ? (
                  await tx.district.create({
                    data: { name, status, regencyId: parentId },
                    select: { id: true },
                  })
                ).id
              : (
                  await tx.village.create({
                    data: {
                      name,
                      status,
                      districtId: parentId,
                      postalCodeId: postalCodeId ?? null,
                    },
                    select: { id: true },
                  })
                ).id;
          created++;
        }
        await tx.identityAuditEvent.create({
          data: {
            actorId: actor.id,
            action:
              matches.length === 1 ? "REFERENCE_UPDATED" : "REFERENCE_CREATED",
            subjectType: level,
            subjectId: id,
          },
        });
      }
      return `${created} ${word.one} dibuat, ${rows.length - created} diperbarui.`;
    },
    { timeout: 60_000 },
  );
}

const rules = (word: string) => [
  "Satu baris salah membatalkan seluruh file. Pesan kesalahan menyebut nomor baris.",
  `Nama ${word} yang muncul lebih dari sekali di induk yang sama tidak bisa diperbarui lewat file; ubah lewat tombol Edit.`,
  `Hanya administrator dengan hak tambah ${word[0].toUpperCase()}${word.slice(1)} yang bisa mengunduh dan mengimpor.`,
];
const status = {
  name: "Status",
  need: "Opsional",
  format: "Y atau N",
  note: "Y = Aktif, N = Tidak aktif. Kosong = Y.",
};
const unique = {
  name: "Unique No",
  need: "Wajib",
  format: "Angka bulat",
  note: "Nomor urut baris. Tidak boleh ganda di file; tidak mengubah ID di aplikasi.",
};

export async function districtTemplate(actor: AccessActor) {
  assertWriter(actor, "district");
  const regencies = await prisma.regency.findMany({
    where: active,
    select: { id: true, name: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  return workbook(
    [DISTRICT_COLUMNS],
    [["Kabupaten", regencies]],
    {
      title: "Petunjuk Import Kecamatan",
      purpose:
        "Menambah atau memperbarui data kecamatan dari satu file Excel. Satu baris satu kecamatan.",
      steps: [
        "Isi sheet Data mulai di bawah judul kolom. Jangan mengubah judul kolom. Contoh satu baris: 1 | Ubud | kode Kabupaten Gianyar | Y.",
        'Kode Kabupaten mengikuti kode di menu Master Data > Area Logistik, tab Kabupaten: pilih "kode - nama" dari dropdown, atau ketik kodenya. Daftar Kabupaten ada di sheet Keterangan.',
        "Simpan sebagai .xlsx lalu unggah lewat tombol Import Kecamatan di Master Data > Area Logistik, tab Kecamatan.",
      ],
      columns: [
        unique,
        {
          name: "Nama Kecamatan",
          need: "Wajib",
          format: "Teks, maks 100",
          note: "Kunci data bersama Kode Kabupaten: nama yang sudah ada di kabupaten itu (huruf besar/kecil tidak dibedakan) diperbarui, nama baru ditambahkan ke kabupaten itu.",
        },
        {
          name: "Kode Kabupaten",
          need: "Wajib",
          format: "Angka",
          note: "Kabupaten tempat kecamatan berada; harus aktif. Nama kecamatan banyak yang sama di kabupaten berbeda, jadi kolom ini wajib.",
        },
        status,
      ],
      data: [
        master("kabupaten", "Kode Kabupaten: induk kecamatan."),
        {
          name: "Kecamatan",
          menu: "Master Data > Area Logistik > Kecamatan",
          use: "Baris yang ditambah atau diperbarui.",
          link: "Induk Kelurahan; tampil di rantai Provinsi > Kabupaten > Kecamatan > Kelurahan.",
        },
      ],
      related: [
        "Kecamatan dipilih di alamat Penerima.",
        "Kabupaten tidak berubah lewat file ini; pindahkan kecamatan ke kabupaten lain lewat tombol Edit.",
      ],
      rules: rules("kecamatan"),
      listColumns: { Kabupaten: "Kode Kabupaten" },
    },
    [{ list: "Kabupaten", column: 2, firstRow: 2 }],
  );
}

export async function villageTemplate(actor: AccessActor) {
  assertWriter(actor, "village");
  const districts = await prisma.district.findMany({
    where: active,
    select: { id: true, name: true, regency: { select: { name: true } } },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  return workbook(
    [VILLAGE_COLUMNS],
    [
      [
        "Kecamatan",
        districts.map((d) => ({
          id: d.id,
          name: d.regency ? `${d.name}, ${d.regency.name}` : d.name,
        })),
      ],
    ],
    {
      title: "Petunjuk Import Kelurahan",
      purpose:
        "Menambah atau memperbarui data kelurahan/desa dari satu file Excel. Satu baris satu kelurahan.",
      steps: [
        "Isi sheet Data mulai di bawah judul kolom. Jangan mengubah judul kolom. Contoh satu baris: 1 | Peliatan | kode Kecamatan Ubud | 80571 | Y.",
        'Kode Kecamatan mengikuti kode di menu Master Data > Area Logistik, tab Kecamatan: pilih "kode - nama, kabupaten" dari dropdown, atau ketik kodenya. Daftar Kecamatan ada di sheet Keterangan.',
        "Simpan sebagai .xlsx lalu unggah lewat tombol Import Kelurahan di Master Data > Area Logistik, tab Kelurahan.",
      ],
      columns: [
        unique,
        {
          name: "Nama Kelurahan",
          need: "Wajib",
          format: "Teks, maks 100",
          note: "Kunci data bersama Kode Kecamatan: nama yang sudah ada di kecamatan itu (huruf besar/kecil tidak dibedakan) diperbarui, nama baru ditambahkan ke kecamatan itu.",
        },
        {
          name: "Kode Kecamatan",
          need: "Wajib",
          format: "Angka",
          note: "Kecamatan tempat kelurahan berada; harus aktif.",
        },
        {
          name: "Kode Pos",
          need: "Opsional",
          format: "Teks, misalnya 80571",
          note: "Harus sudah ada dan aktif di tab Kode Pos. Kosong = tidak diubah.",
        },
        status,
      ],
      data: [
        {
          name: "Kecamatan",
          menu: "Master Data > Area Logistik > Kecamatan",
          use: "Kode Kecamatan: induk kelurahan.",
          link: "Kecamatan menunjuk Kabupaten, Kabupaten menunjuk Provinsi.",
        },
        {
          name: "Kode Pos",
          menu: "Master Data > Area Logistik > Kode Pos",
          use: "Kode Pos kelurahan; satu kode pos dipakai banyak kelurahan.",
          link: "Tampil di daftar Kelurahan.",
        },
      ],
      related: [
        "Kelurahan dipilih di alamat Penerima.",
        "Kecamatan tidak berubah lewat file ini; pindahkan kelurahan lewat tombol Edit.",
      ],
      rules: rules("kelurahan"),
      listColumns: { Kecamatan: "Kode Kecamatan" },
    },
    [{ list: "Kecamatan", column: 2, firstRow: 2 }],
  );
}
