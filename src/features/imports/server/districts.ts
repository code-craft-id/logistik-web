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
import { master } from "@/lib/excel/guide-data";
import { cell, invalid, readRows, workbook } from "@/lib/excel/import-sheet";

/**
 * Template Import Kecamatan (NEXT-STEPS-WILAYAH Langkah 3, 2026-12-04). No
 * provider template was observed, so it follows the Kabupaten file (Unique
 * No, name, parent code, Status Y/N) with the Kabupaten required: kecamatan
 * names repeat across Indonesia, so a row is matched by name
 * (case-insensitive) inside its Kabupaten only. Kode Kabupaten is the LMS id.
 * ASSUMPTION for the owner to confirm. Kelurahan has no Excel (owner
 * 2026-12-04).
 */
export const DISTRICT_COLUMNS = [
  "Unique No",
  "Nama Kecamatan",
  "Kode Kabupaten",
  "Status",
];
const live = { deletedAt: null };
const active = { ...live, status: "ACTIVE" as const };

export function parseDistrictFile(bytes: Uint8Array) {
  const numbers = new Set<number>();
  const names = new Set<string>();
  return readRows(bytes, DISTRICT_COLUMNS).map((r) => {
    const unique = r.required(r.whole(0), 0);
    if (numbers.has(unique)) r.bad(`Unique No ${unique} ganda di file.`);
    numbers.add(unique);
    const name = r.required(r.text(1, 100), 1);
    const regencyId = r.required(r.whole(2), 2);
    const key = `${regencyId}|${name.toUpperCase()}`;
    if (names.has(key))
      r.bad(
        `Nama Kecamatan ${name} ganda di file untuk Kode Kabupaten yang sama.`,
      );
    names.add(key);
    const flag = cell(r.raw[3]).toUpperCase() || "Y";
    if (flag !== "Y" && flag !== "N") r.bad("Status diisi Y atau N.");
    return {
      line: r.line,
      name,
      regencyId,
      status: flag === "Y" ? ("ACTIVE" as const) : ("INACTIVE" as const),
    };
  });
}

/** Area data is shared: administrators with create rights only. */
function assertWriter(actor: AccessActor) {
  assertPermission(actor, "create", "district");
  if (!isAdministrator(actor))
    throw new IdentityError(
      "FORBIDDEN",
      403,
      "Data bersama memerlukan administrator.",
    );
}

export async function importDistricts(actor: AccessActor, bytes: Uint8Array) {
  assertWriter(actor);
  const rows = parseDistrictFile(bytes);
  return prisma.$transaction(
    async (tx) => {
      const regencyIds = [...new Set(rows.map((r) => r.regencyId))];
      const [regencies, existing] = await Promise.all([
        tx.regency.findMany({
          where: { ...active, id: { in: regencyIds } },
          select: { id: true },
        }),
        tx.district.findMany({
          where: { ...live, regencyId: { in: regencyIds } },
          select: { id: true, name: true, regencyId: true },
        }),
      ]);
      const known = new Set(regencies.map((r) => r.id));
      const byKey = new Map<string, number[]>();
      for (const row of existing) {
        const key = `${row.regencyId}|${row.name.trim().toUpperCase()}`;
        byKey.set(key, [...(byKey.get(key) ?? []), row.id]);
      }
      let created = 0;
      for (const { line, name, regencyId, status } of rows) {
        const bad = (message: string) => invalid(`Baris ${line}: ${message}`);
        if (!known.has(regencyId))
          bad("Kode Kabupaten tidak ditemukan atau tidak aktif.");
        const matches = byKey.get(`${regencyId}|${name.toUpperCase()}`) ?? [];
        if (matches.length > 1)
          bad(
            `Nama Kecamatan ${name} ada ${matches.length} kali di Kabupaten ini.`,
          );
        let id: number;
        if (matches.length === 1) {
          assertPermission(actor, "update", "district");
          id = matches[0];
          await tx.district.update({ where: { id }, data: { name, status } });
        } else {
          id = (
            await tx.district.create({
              data: { name, status, regencyId },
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
            subjectType: "district",
            subjectId: id,
          },
        });
      }
      return `${created} kecamatan dibuat, ${rows.length - created} diperbarui.`;
    },
    { timeout: 60_000 },
  );
}

export async function districtTemplate(actor: AccessActor) {
  assertWriter(actor);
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
        {
          name: "Unique No",
          need: "Wajib",
          format: "Angka bulat",
          note: "Nomor urut baris. Tidak boleh ganda di file; tidak mengubah ID di aplikasi.",
        },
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
        {
          name: "Status",
          need: "Opsional",
          format: "Y atau N",
          note: "Y = Aktif, N = Tidak aktif. Kosong = Y.",
        },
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
      rules: [
        "Satu baris salah membatalkan seluruh file. Pesan kesalahan menyebut nomor baris.",
        "Nama kecamatan yang muncul lebih dari sekali di kabupaten yang sama tidak bisa diperbarui lewat file; ubah lewat tombol Edit.",
        "Hanya administrator dengan hak tambah Kecamatan yang bisa mengunduh dan mengimpor.",
      ],
      listColumns: { Kabupaten: "Kode Kabupaten" },
    },
    [{ list: "Kabupaten", column: 2, firstRow: 2 }],
  );
}
