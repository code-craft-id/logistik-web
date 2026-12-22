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
import {
  byCode,
  codeOf,
  type DropdownItem,
  writeWithDropdowns,
} from "@/lib/excel/dropdowns";
import { master } from "@/lib/excel/guide-data";
import { appendGuideSheets, type GuideSpec } from "@/lib/excel/template-guide";
import { writeXlsx } from "@/lib/excel/tidy";
import { accountKind } from "../accounting-contracts";
import { accountingWrite } from "./accounting";

/**
 * Perkiraan Export Excel, Template Import and Import Data (sandbox buttons,
 * OBSERVED 2026-11-26). Columns follow the LMS account form. Import upserts
 * by Kode Akun in one transaction through the same validation as the form
 * (Induk loops, Kategori Rugi Laba only on revenue / expense, Kas only on
 * assets); one bad row saves nothing.
 */
export const ACCOUNT_COLUMNS = [
  "Kode Akun",
  "Nama Akun",
  "Inisial",
  "Jenis",
  "Kode Kategori Akun",
  "Kode Induk",
  "Kode Kategori Rugi Laba",
  "Kode Cabang",
  "Kas/Bank",
  "Tampil",
  "Aktif",
] as const;
export const ACCOUNT_IMPORT_MAX_BYTES = 1024 * 1024;
const MAX_ROWS = 2000;
const yes = (v: boolean) => (v ? "Y" : "N");

function workbook(rows: (string | number)[][]) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([[...ACCOUNT_COLUMNS], ...rows]),
    "Perkiraan",
  );
  return writeXlsx(book);
}

export async function accountsWorkbook(actor: AccessActor) {
  assertPermission(actor, "view", "finance_account");
  const accounts = await prisma.finAccount.findMany({
    where: { deletedAt: null },
    orderBy: { code: "asc" },
    select: {
      code: true,
      name: true,
      initial: true,
      kind: true,
      isCash: true,
      visible: true,
      active: true,
      category: { select: { code: true } },
      parent: { select: { code: true } },
      plCategory: { select: { code: true } },
      branch: { select: { code: true } },
    },
  });
  return workbook(
    accounts.map((a) => [
      a.code,
      a.name,
      a.initial ?? "",
      a.kind,
      a.category.code,
      a.parent?.code ?? "",
      a.plCategory?.code ?? "",
      a.branch?.code ?? "",
      yes(a.isCash),
      yes(a.visible),
      yes(a.active),
    ]),
  );
}

const ACCOUNT_GUIDE: GuideSpec = {
  title: "Petunjuk Import Perkiraan (Data Akun)",
  purpose:
    "Menambah akun baru atau memperbarui akun yang sudah ada dari satu file Excel. Satu baris satu akun.",
  steps: [
    "Isi sheet Perkiraan mulai di bawah judul kolom. Baris contoh boleh diganti. Jangan mengubah judul kolom.",
    "Kode Kategori Akun, Kode Induk, Kode Kategori Rugi Laba, dan Kode Cabang diisi kode (teks), bukan angka ID.",
    "Simpan sebagai .xlsx lalu unggah di halaman Data Akun.",
  ],
  columns: [
    {
      name: "Kode Akun",
      need: "Wajib",
      format: "Teks, unik",
      note: "Contoh 1-1100. Kode yang sudah ada akan diperbarui.",
    },
    {
      name: "Nama Akun",
      need: "Wajib",
      format: "Teks",
      note: "Nama perkiraan.",
    },
    {
      name: "Inisial",
      need: "Opsional",
      format: "Teks, maks 20",
      note: "Singkatan.",
    },
    {
      name: "Jenis",
      need: "Wajib",
      format: "Salah satu nilai",
      note: "ASSET (aset), LIABILITY (kewajiban), EQUITY (modal), REVENUE (pendapatan) atau EXPENSE (beban).",
    },
    {
      name: "Kode Kategori Akun",
      need: "Wajib",
      format: "Kode",
      note: "Dari Akunting > Master > Kategori Akun.",
    },
    {
      name: "Kode Induk",
      need: "Opsional",
      format: "Kode",
      note: "Kode akun induk. Induk harus sudah ada atau ditulis di baris sebelumnya.",
    },
    {
      name: "Kode Kategori Rugi Laba",
      need: "Opsional",
      format: "Kode",
      note: "Hanya untuk REVENUE / EXPENSE.",
    },
    {
      name: "Kode Cabang",
      need: "Opsional",
      format: "Kode",
      note: "Isi bila akun khusus satu cabang; kosong = semua cabang.",
    },
    {
      name: "Kas/Bank",
      need: "Opsional",
      format: "Y / N (1 / 0)",
      note: "Kosong = N. Hanya untuk ASSET.",
    },
    {
      name: "Tampil",
      need: "Opsional",
      format: "Y / N (1 / 0)",
      note: "Kosong = Y.",
    },
    {
      name: "Aktif",
      need: "Opsional",
      format: "Y / N (1 / 0)",
      note: "Kosong = Y.",
    },
  ],
  data: [
    master("kategoriAkun", "Kode Kategori Akun: kelompok akun."),
    master("induk", "Kode Induk: akun induk."),
    master("kategoriRugiLaba", "Kode Kategori Rugi Laba: posisi di Rugi Laba."),
    master("cabang", "Kode Cabang: cabang pemilik akun."),
  ],
  related: [
    "Akun dipakai di semua kasir (Kas Bank), Bukti Jurnal Umum, Memorial dan Biaya Aktual.",
    "Akun dengan Kas/Bank = Y muncul sebagai pilihan Kas & Bank di kasir, Buku Bank dan Rekonsiliasi Bank.",
    "Saldo akun tampil di Buku Besar, Neraca Saldo, Neraca dan Rugi Laba setelah jurnal diposting.",
  ],
  rules: [
    `Maksimal ${MAX_ROWS} baris per file.`,
    "Sheet Petunjuk ini boleh dibiarkan; import hanya membaca sheet Perkiraan.",
    "Satu baris salah membatalkan seluruh file; pesan menyebut nomor barisnya.",
  ],
};

type AccountLists = Record<
  "categories" | "parents" | "plCategories" | "branches",
  DropdownItem[]
>;

/** Code lists for the Perkiraan template dropdowns. */
export async function accountTemplateLists(): Promise<AccountLists> {
  const live = { deletedAt: null };
  const pick = { code: true, name: true } as const;
  const order = { code: "asc" as const };
  const [categories, parents, plCategories, branches] = await Promise.all([
    prisma.finCategory.findMany({
      where: { ...live, kind: "ACCOUNT" },
      select: pick,
      orderBy: order,
    }),
    prisma.finAccount.findMany({
      where: live,
      select: pick,
      orderBy: order,
      take: 5000,
    }),
    prisma.finPlCategory.findMany({
      where: live,
      select: pick,
      orderBy: order,
    }),
    prisma.branch.findMany({ where: live, select: pick, orderBy: order }),
  ]);
  const items = (list: { code: string; name: string }[]) =>
    list.map((x) => ({ id: x.code, name: x.name }));
  return {
    categories: items(categories),
    parents: items(parents),
    plCategories: items(plCategories),
    branches: items(branches),
  };
}

export function accountTemplate(
  lists: AccountLists = {
    categories: [],
    parents: [],
    plCategories: [],
    branches: [],
  },
) {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    book,
    XLSX.utils.aoa_to_sheet([
      [...ACCOUNT_COLUMNS],
      [
        "1-1100",
        "Kas Kecil",
        "KK",
        "ASSET",
        "KODE-KATEGORI",
        "1-1000",
        "",
        "",
        "Y",
        "Y",
        "Y",
      ],
    ]),
    "Perkiraan",
  );
  appendGuideSheets(book, ACCOUNT_GUIDE);
  // Header row, then data from row 2. Y/N columns also accept 1/0 and YA.
  const span: [number, number] = [2, 1 + MAX_ROWS];
  const yesNo = { rows: span, values: ["Y", "N"], style: "warning" } as const;
  return writeWithDropdowns(book, "Perkiraan", [
    {
      column: 3,
      rows: span,
      title: "Jenis",
      values: accountKind.options,
      style: "warning",
    },
    byCode(4, span, "Kategori Akun", lists.categories),
    byCode(5, span, "Akun Induk", lists.parents),
    byCode(6, span, "Kategori Rugi Laba", lists.plCategories),
    byCode(7, span, "Cabang", lists.branches),
    { column: 8, title: "Kas/Bank", ...yesNo },
    { column: 9, title: "Tampil", ...yesNo },
    { column: 10, title: "Aktif", ...yesNo },
  ]);
}

const text = (v: unknown) =>
  v === undefined || v === null ? "" : String(v).trim();
const flag = (v: unknown, fallback: boolean) => {
  const t = text(v).toUpperCase();
  if (!t) return fallback;
  if (["Y", "YA", "YES", "1", "TRUE"].includes(t)) return true;
  if (["N", "TIDAK", "NO", "0", "FALSE"].includes(t)) return false;
  return null;
};

export async function importAccounts(actor: AccessActor, bytes: Uint8Array) {
  assertPermission(actor, "manage", "finance_account");
  let rows: unknown[][] = [];
  let headerAt = 0;
  let cut = false;
  try {
    const book = readBoundedWorkbook(bytes);
    // Smart read: any sheet, header row anywhere in the first 20 rows, so a
    // guide sheet or note lines above the header can stay in the file.
    for (const sheetName of book.SheetNames) {
      const sheetRows = XLSX.utils.sheet_to_json<unknown[]>(
        book.Sheets[sheetName],
        { header: 1, blankrows: false },
      );
      const at = sheetRows
        .slice(0, 20)
        .findIndex((r) => ACCOUNT_COLUMNS.every((c, i) => text(r[i]) === c));
      if (at >= 0) {
        rows = sheetRows.slice(at);
        headerAt = at;
        cut = sheetWasCut(book.Sheets[sheetName]);
        break;
      }
    }
  } catch {
    throw new IdentityError("INVALID_IMPORT", 400, "File Excel tidak terbaca.");
  }
  if (cut) throw new IdentityError("INVALID_IMPORT", 400, SHEET_TOO_LONG);
  if (!rows.length)
    throw new IdentityError(
      "INVALID_IMPORT",
      400,
      "Judul kolom tidak ditemukan. Gunakan Template Import.",
    );
  const data = rows.slice(1).filter((r) => r.some((c) => text(c)));
  if (!data.length)
    throw new IdentityError("INVALID_IMPORT", 400, "File tidak berisi data.");
  if (data.length > MAX_ROWS)
    throw new IdentityError(
      "INVALID_IMPORT",
      400,
      `Maksimal ${MAX_ROWS} baris per file.`,
    );

  return prisma.$transaction(
    async (tx) => {
      // Same global finance write locks as the account form (FIN-02).
      await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock_shared(71642, 1)`;
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(71643, 1)`;
      const current = await loadAccessActor(tx, actor.id);
      assertPermission(current, "manage", "finance_account");
      const [categories, plCategories, branches] = await Promise.all([
        tx.finCategory.findMany({
          where: { kind: "ACCOUNT", deletedAt: null },
          select: { id: true, code: true },
        }),
        tx.finPlCategory.findMany({
          where: { deletedAt: null },
          select: { id: true, code: true },
        }),
        tx.branch.findMany({
          where: { deletedAt: null },
          select: { id: true, code: true },
        }),
      ]);
      const byCode = (list: { id: number; code: string }[]) =>
        new Map(list.map((x) => [x.code.toUpperCase(), x.id]));
      const category = byCode(categories);
      const pl = byCode(plCategories);
      const branch = byCode(branches);
      let created = 0;
      let updated = 0;
      for (const [index, r] of data.entries()) {
        const line = headerAt + index + 2;
        const bad = (message: string): never => {
          throw new IdentityError(
            "INVALID_IMPORT",
            400,
            `Baris ${line}: ${message}`,
          );
        };
        const code = text(r[0]);
        if (!code) bad("Kode Akun wajib diisi.");
        const categoryId = category.get(codeOf(text(r[4])).toUpperCase());
        if (!categoryId)
          bad(`Kode Kategori Akun "${text(r[4])}" tidak ditemukan.`);
        const parentCode = codeOf(text(r[5]));
        const parentId = parentCode
          ? (
              await tx.finAccount.findFirst({
                where: { code: parentCode, deletedAt: null },
                select: { id: true },
              })
            )?.id
          : undefined;
        if (parentCode && !parentId)
          bad(
            `Kode Induk "${parentCode}" tidak ditemukan (isi induk di baris sebelumnya).`,
          );
        const plCode = codeOf(text(r[6])).toUpperCase();
        const plCategoryId = plCode ? pl.get(plCode) : undefined;
        if (plCode && !plCategoryId)
          bad(`Kode Kategori Rugi Laba "${text(r[6])}" tidak ditemukan.`);
        const branchCode = codeOf(text(r[7])).toUpperCase();
        const branchId = branchCode ? branch.get(branchCode) : undefined;
        if (branchCode && !branchId)
          bad(`Kode Cabang "${text(r[7])}" tidak ditemukan.`);
        const isCash = flag(r[8], false);
        const visible = flag(r[9], true);
        const active = flag(r[10], true);
        if (isCash === null || visible === null || active === null)
          bad("Kas/Bank, Tampil dan Aktif diisi Y atau N.");
        const existing = await tx.finAccount.findFirst({
          where: { code },
          select: { id: true, deletedAt: true },
        });
        if (existing?.deletedAt) bad(`Kode Akun "${code}" sudah dihapus.`);
        try {
          await accountingWrite(tx, current, {
            key: randomUUID(),
            action: "finance_account.manage",
            entity: "account",
            id: existing?.id,
            code,
            name: text(r[1]),
            initial: text(r[2]),
            kind: text(r[3]).toUpperCase(),
            categoryId,
            parentId,
            plCategoryId,
            branchId,
            isCash,
            visible,
            active,
          });
        } catch (error) {
          if (error instanceof IdentityError) bad(error.message);
          bad("Isi baris tidak valid (periksa Nama, Jenis dan panjang kolom).");
        }
        if (existing) updated++;
        else created++;
      }
      return { created, updated };
    },
    { timeout: 60_000 },
  );
}
