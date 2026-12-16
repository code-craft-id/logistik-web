import "server-only";

import { randomUUID } from "node:crypto";
import * as XLSX from "xlsx";
import type { AccessActor } from "@/features/identity/permissions";
import {
  assertPermission,
  IdentityError,
  loadAccessActor,
} from "@/features/identity/server/access";
import { prisma } from "@/lib/db";
import {
  readBoundedWorkbook,
  SHEET_TOO_LONG,
  sheetWasCut,
} from "@/lib/excel/bounded-read";
import { byCode, codeOf, writeWithDropdowns } from "@/lib/excel/dropdowns";
import { master } from "@/lib/excel/guide-data";
import { appendGuideSheets } from "@/lib/excel/template-guide";
import { accountingWrite } from "./accounting";

/**
 * Assets Template Import and Import Data (K3). Adds new assets only, through
 * the same validation as the form; one bad row saves nothing.
 */
export const ASSET_COLUMNS = [
  "Jenis Aktiva",
  "Kategori",
  "Kode Cabang",
  "Unit",
  "Tgl Perolehan",
  "Hrg Perolehan",
  "Kel",
  "Penambahan",
  "Pengurangan",
  "Masa (Bulan)",
  "Keterangan",
] as const;
const MAX_ROWS = 500;

/** Lists for the Assets template dropdowns. */
export async function assetTemplateLists() {
  const [categories, branches] = await Promise.all([
    prisma.finAssetCategory.findMany({
      where: { active: true, deletedAt: null },
      select: { name: true },
      orderBy: { name: "asc" },
    }),
    prisma.branch.findMany({
      where: { deletedAt: null },
      select: { code: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return {
    categories: categories.map((c) => c.name),
    branches: branches.map((b) => ({ id: b.code, name: b.name })),
  };
}

export function assetTemplate(
  lists: { categories: string[]; branches: { id: string; name: string }[] } = {
    categories: [],
    branches: [],
  },
) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([[...ASSET_COLUMNS]]),
    "Assets",
  );
  appendGuideSheets(book, {
    title: "Petunjuk Import Aset",
    purpose:
      "Menambah aset baru dari satu file Excel. Satu baris satu aset. Import hanya menambah, tidak mengubah aset yang sudah ada.",
    steps: [
      "Isi sheet Assets mulai di baris 2, di bawah judul kolom. Jangan mengubah judul kolom.",
      'Kategori: pilih nama dari dropdown. Kode Cabang: pilih "kode - nama" dari dropdown atau ketik kodenya.',
      "Simpan sebagai .xlsx lalu unggah di halaman Import Aset.",
    ],
    columns: [
      {
        name: "Jenis Aktiva",
        need: "Wajib",
        format: "Teks",
        note: "Nama aset.",
      },
      {
        name: "Kategori",
        need: "Wajib",
        format: "Teks",
        note: "Nama Kategori Assets yang aktif (Akunting > Kategori Assets).",
      },
      {
        name: "Kode Cabang",
        need: "Opsional",
        format: "Teks",
        note: "Kosong = Nasional.",
      },
      {
        name: "Unit",
        need: "Opsional",
        format: "Angka bulat",
        note: "Kosong dianggap 1.",
      },
      {
        name: "Tgl Perolehan",
        need: "Wajib",
        format: "YYYY-MM-DD",
        note: "Ketik sebagai teks.",
      },
      {
        name: "Hrg Perolehan",
        need: "Wajib",
        format: "Angka tanpa titik ribuan",
        note: "Contoh 15000000.",
      },
      { name: "Kel", need: "Opsional", format: "Teks", note: "Kelompok aset." },
      {
        name: "Penambahan, Pengurangan",
        need: "Opsional",
        format: "Angka",
        note: "Kosong dianggap 0.",
      },
      {
        name: "Masa (Bulan)",
        need: "Wajib",
        format: "Angka bulat",
        note: "Masa manfaat dalam bulan.",
      },
      {
        name: "Keterangan",
        need: "Opsional",
        format: "Teks",
        note: "Catatan.",
      },
    ],
    data: [
      master(
        "kategoriAset",
        "Kategori: kelompok aset (dicocokkan dengan nama).",
      ),
      master("cabang", "Cabang: cabang pemilik aset."),
    ],
    related: [
      "Aset tampil di Akunting > Assets dengan penyusutan garis lurus per bulan, akumulasi dan nilai buku.",
      "Penyusutan belum diposting ke jurnal, jadi belum masuk Neraca dan Rugi Laba.",
    ],
    rules: [
      `Maksimal ${MAX_ROWS} baris per file.`,
      "Satu baris salah membatalkan seluruh file. Pesan kesalahan menyebut nomor baris.",
    ],
  });
  // Header row, then data from row 2. Categories are matched by name.
  const span: [number, number] = [2, 1 + MAX_ROWS];
  return writeWithDropdowns(book, "Assets", [
    {
      column: 1,
      rows: span,
      title: "Kategori",
      values: lists.categories,
      style: "warning",
    },
    byCode(2, span, "Cabang", lists.branches),
  ]);
}

const text = (v: unknown) =>
  v === undefined || v === null ? "" : String(v).trim();
const invalid = (message: string): never => {
  throw new IdentityError("INVALID_IMPORT", 400, message);
};

export function parseAssetRows(bytes: Uint8Array) {
  let rows: unknown[][] = [];
  let cut = false;
  try {
    const book = readBoundedWorkbook(bytes);
    const sheet = book.Sheets[book.SheetNames[0]];
    cut = sheetWasCut(sheet);
    rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      blankrows: false,
    });
  } catch {
    invalid("File Excel tidak terbaca.");
  }
  if (cut) invalid(SHEET_TOO_LONG);
  if (!ASSET_COLUMNS.every((c, i) => text(rows[0]?.[i]) === c))
    invalid("Judul kolom tidak cocok. Gunakan Template Import.");
  const data = rows.slice(1).filter((r) => r.some((c) => text(c)));
  if (!data.length) invalid("File tidak berisi data.");
  if (data.length > MAX_ROWS) invalid(`Maksimal ${MAX_ROWS} baris per file.`);
  return data;
}

export async function importAssets(actor: AccessActor, bytes: Uint8Array) {
  assertPermission(actor, "manage", "finance_account");
  const data = parseAssetRows(bytes);
  return prisma.$transaction(
    async (tx) => {
      // Same global finance write locks as the asset form (FIN-02).
      await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock_shared(71642, 1)`;
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(71643, 1)`;
      const current = await loadAccessActor(tx, actor.id);
      assertPermission(current, "manage", "finance_account");
      const [categories, branches] = await Promise.all([
        tx.finAssetCategory.findMany({
          where: { active: true, deletedAt: null },
          select: { id: true, name: true },
        }),
        tx.branch.findMany({
          where: { deletedAt: null },
          select: { id: true, code: true },
        }),
      ]);
      const category = new Map(
        categories.map((c) => [c.name.toUpperCase(), c.id]),
      );
      const branch = new Map(branches.map((b) => [b.code.toUpperCase(), b.id]));
      for (const [index, r] of data.entries()) {
        const bad = (message: string) =>
          invalid(`Baris ${index + 2}: ${message}`);
        const categoryId = category.get(text(r[1]).toUpperCase());
        if (!categoryId) bad(`Kategori "${text(r[1])}" tidak ditemukan.`);
        const code = codeOf(text(r[2])).toUpperCase();
        const branchId = code ? branch.get(code) : undefined;
        if (code && !branchId) bad(`Kode Cabang "${code}" tidak ditemukan.`);
        try {
          await accountingWrite(tx, current, {
            key: randomUUID(),
            action: "finance_account.asset",
            name: text(r[0]),
            categoryId,
            branchId,
            units: text(r[3]) || 1,
            acquiredOn: text(r[4]),
            cost: text(r[5]),
            groupLabel: text(r[6]) || undefined,
            additions: text(r[7]) || "0",
            reductions: text(r[8]) || "0",
            lifeMonths: text(r[9]),
            note: text(r[10]) || undefined,
          });
        } catch (error) {
          if (error instanceof IdentityError) bad(error.message);
          bad("Isi tidak valid (periksa nama, tanggal, angka dan masa bulan).");
        }
      }
      return { created: data.length };
    },
    { timeout: 60_000 },
  );
}
