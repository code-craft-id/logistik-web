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
 * Provider Template Import Kabupaten (NEXT-STEPS-WILAYAH.md, 2026-12-03):
 * Unique No | Nama Kabupaten | Branch Group | Status. Unique No is the
 * provider's own number, not an LMS id, so it only has to be unique in the
 * file. The key is the regency name (case-insensitive): a name that exists
 * is updated, a new name is added. The provider writes "Gianyar" where the
 * Kepmendagri data says "Kabupaten Gianyar": with no exact match the name is
 * compared without the Kabupaten / Kota (Administrasi) prefix (owner
 * 2026-12-04); two such matches (Kabupaten and Kota Bandung) are refused.
 * Branch Group is the LMS branch id.
 */
export const REGENCY_COLUMNS = [
  "Unique No.",
  "Nama Kabupaten",
  "Branch Group",
  "Status",
];
/** LMS templates before 2026-12-04 wrote "Unique No" without the dot. */
const OLD_COLUMNS = ["Unique No", ...REGENCY_COLUMNS.slice(1)];

function regencyRows(bytes: Uint8Array) {
  try {
    return readRows(bytes, REGENCY_COLUMNS);
  } catch (error) {
    if (
      error instanceof IdentityError &&
      error.message.startsWith("Judul kolom tidak cocok")
    )
      return readRows(bytes, OLD_COLUMNS);
    throw error;
  }
}
const live = { deletedAt: null };
const PREFIX = /^(KABUPATEN|KOTA)(\s+ADMINISTRASI)?\s+/;
const bare = (key: string) => key.replace(PREFIX, "");

export function parseRegencyFile(bytes: Uint8Array) {
  const numbers = new Set<number>();
  const names = new Set<string>();
  return regencyRows(bytes).map((r) => {
    const unique = r.required(r.whole(0), 0);
    if (numbers.has(unique)) r.bad(`Unique No ${unique} ganda di file.`);
    numbers.add(unique);
    const name = r.required(r.text(1, 100), 1);
    const key = name.toUpperCase();
    if (names.has(key)) r.bad(`Nama Kabupaten ${name} ganda di file.`);
    names.add(key);
    const flag = cell(r.raw[3]).toUpperCase() || "Y";
    if (flag !== "Y" && flag !== "N") r.bad("Status diisi Y atau N.");
    return {
      line: r.line,
      name,
      key,
      branchId: r.whole(2),
      status: flag === "Y" ? ("ACTIVE" as const) : ("INACTIVE" as const),
    };
  });
}

/** Kabupaten are shared data: administrators with create rights only. */
function assertWriter(actor: AccessActor) {
  assertPermission(actor, "create", "regency");
  if (!isAdministrator(actor))
    throw new IdentityError(
      "FORBIDDEN",
      403,
      "Data bersama memerlukan administrator.",
    );
}

export async function importRegencies(actor: AccessActor, bytes: Uint8Array) {
  assertWriter(actor);
  const rows = parseRegencyFile(bytes);
  return prisma.$transaction(
    async (tx) => {
      const [existing, branches] = await Promise.all([
        tx.regency.findMany({
          where: live,
          select: { id: true, name: true },
        }),
        tx.branch.findMany({
          where: {
            ...live,
            status: "ACTIVE",
            id: { in: rows.flatMap((r) => (r.branchId ? [r.branchId] : [])) },
          },
          select: { id: true },
        }),
      ]);
      const byName = new Map<string, { id: number; name: string }[]>();
      const byBare = new Map<string, { id: number; name: string }[]>();
      for (const regency of existing) {
        const key = regency.name.trim().toUpperCase();
        byName.set(key, [...(byName.get(key) ?? []), regency]);
        byBare.set(bare(key), [...(byBare.get(bare(key)) ?? []), regency]);
      }
      const known = new Set(branches.map((b) => b.id));
      let created = 0;
      for (const { line, name, key, branchId, status } of rows) {
        const bad = (message: string) => invalid(`Baris ${line}: ${message}`);
        if (branchId && !known.has(branchId))
          bad("Branch Group tidak ditemukan atau cabang tidak aktif.");
        const exact = byName.get(key) ?? [];
        if (exact.length > 1)
          bad(`Nama Kabupaten ${name} ada ${exact.length} kali di data.`);
        // Without the prefix only when the file name has none of its own.
        const loose =
          exact.length || bare(key) !== key ? [] : (byBare.get(key) ?? []);
        if (loose.length > 1)
          bad(
            `Nama Kabupaten ${name} cocok dengan ${loose.map((r) => r.name).join(" dan ")}; tulis nama lengkapnya.`,
          );
        const matches = exact.length ? exact : loose;
        // A prefix match keeps the official name; an exact one may fix case.
        const data = {
          ...(exact.length || !matches.length ? { name } : {}),
          status,
          ...(branchId ? { branchId } : {}),
        };
        let id: number;
        if (matches.length === 1) {
          assertPermission(actor, "update", "regency");
          id = matches[0].id;
          await tx.regency.update({ where: { id }, data });
        } else {
          id = (
            await tx.regency.create({
              data: { ...data, name },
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
            subjectType: "regency",
            subjectId: id,
          },
        });
      }
      return `${created} kabupaten dibuat, ${rows.length - created} diperbarui.`;
    },
    { timeout: 60_000 },
  );
}

export async function regencyTemplate(actor: AccessActor) {
  assertWriter(actor);
  const branches = await prisma.branch.findMany({
    where: { ...live, status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  // Same layout as the provider template: title row, header, and the
  // "Ket" notes with Contoh Pengisian beside the table (owner 2026-12-04).
  const side = (row: string[]) => ["", "", "", "", "", ...row];
  return workbook(
    [
      ["Kabupaten"],
      [...REGENCY_COLUMNS, "", "Ket:"],
      side([
        "1. Branch Group Silakan kode nya mengikuti kode yang ada di menu master kantor cabang",
      ]),
      side(["2. Status Y=aktif, N=nonaktif"]),
      side(["Contoh Pengisian"]),
      side(REGENCY_COLUMNS),
      ["", "", "", "", "", "1", "Gianyar", "1", "Y"],
    ],
    [["Cabang", branches]],
    {
      title: "Petunjuk Import Kabupaten",
      purpose:
        "Menambah atau memperbarui data kabupaten dari satu file Excel. Satu baris satu kabupaten.",
      steps: [
        "Isi sheet Data mulai di bawah judul kolom. Jangan mengubah judul kolom. Contoh satu baris: 1 | Gianyar | 1 | Y (lihat Contoh Pengisian di samping tabel).",
        'Silakan kode nya mengikuti kode yang ada di menu master kantor cabang: pilih "kode - nama" di kolom Branch Group dari dropdown, atau ketik kodenya. Daftar Cabang ada di sheet Keterangan.',
        "Simpan sebagai .xlsx lalu unggah lewat tombol Import Kabupaten di Master Data > Area Logistik, tab Kabupaten.",
      ],
      columns: [
        {
          name: "Unique No.",
          need: "Wajib",
          format: "Angka bulat",
          note: "Nomor urut baris. Tidak boleh ganda di file; tidak mengubah ID di aplikasi.",
        },
        {
          name: "Nama Kabupaten",
          need: "Wajib",
          format: "Teks, maks 100",
          note: "Kunci data: nama yang sudah ada (huruf besar/kecil tidak dibedakan) diperbarui, nama baru ditambahkan. Nama tanpa awalan (Gianyar) dicocokkan ke Kabupaten Gianyar atau Kota Gianyar; bila keduanya ada (Bandung), tulis nama lengkap Kabupaten Bandung atau Kota Bandung.",
        },
        {
          name: "Branch Group",
          need: "Opsional",
          format: "Angka",
          note: "Kode cabang yang melayani kabupaten ini (menu Kantor > Kantor Cabang). Kosong = tidak diubah.",
        },
        {
          name: "Status",
          need: "Opsional",
          format: "Y atau N",
          note: "Y = Aktif, N = Tidak aktif. Kosong = Y.",
        },
      ],
      data: [
        master("cabang", "Branch Group: cabang yang melayani kabupaten."),
        master("kabupaten", "Baris yang ditambah atau diperbarui."),
      ],
      related: [
        "Kabupaten dipilih di alamat Customer dan Penerima (kolom Kode Kabupaten di template import keduanya).",
        "Provinsi dan Initial Airport tidak ada di file ini; isi lewat tombol Edit di tab Kabupaten.",
      ],
      rules: [
        "Satu baris salah membatalkan seluruh file. Pesan kesalahan menyebut nomor baris.",
        "Nama yang muncul lebih dari sekali di data aplikasi tidak bisa diperbarui lewat file; ubah lewat tombol Edit.",
        "Hanya administrator dengan hak tambah Kabupaten yang bisa mengunduh dan mengimpor.",
      ],
      listColumns: { Cabang: "Branch Group" },
    },
    [{ list: "Cabang", column: 2, firstRow: 3 }],
  );
}
