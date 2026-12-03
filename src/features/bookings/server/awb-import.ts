import "server-only";

import * as XLSX from "xlsx";
import {
  type AccessActor,
  isAdministrator,
  permitsBranch,
} from "@/features/identity/permissions";
import {
  assertPermission,
  IdentityError,
} from "@/features/identity/server/access";
import { readable } from "@/features/sales/server/parties";
import { prisma } from "@/lib/db";
import { Prisma } from "@/lib/db/generated/client";
import { byName, nameLabels, writeWithDropdowns } from "@/lib/excel/dropdowns";
import { master } from "@/lib/excel/guide-data";
import {
  appendGuideSheets,
  type GuideColumn,
} from "@/lib/excel/template-guide";
import { missingAwbFields } from "../required-fields";
import {
  type CreateTransactionInput,
  createTransactionSchema,
} from "../schemas";
import { calculateDimensionTotals, createTransaction } from "./service";

type DimensionRowInput = Parameters<typeof calculateDimensionTotals>[0];

/**
 * AWB Template Import / Import Data with the provider's columns (template
 * supplied by the owner 2026-11-27). Codes are LMS ids listed on the
 * Keterangan sheet. Destination Code is an LMS branch (provider: kecamatan).
 * No tariff is in the file, so Grand Total stays empty.
 * Every row is checked first and every problem is listed with its row and
 * column. If any problem exists, nothing is saved.
 */
// Column positions; "Name", "Address", "Phone" repeat so headers cannot key them.
export const AWB_COLUMNS = [
  "Connote No.",
  "DO / Reff",
  "Tanggal",
  "Pickup BY",
  "Pickup Kode",
  "Origin",
  "Origin Code",
  "Destination",
  "Destination Code",
  "Customer",
  "Customer Code",
  "Moda",
  "Moda Code",
  "Service",
  "Service Code",
  "Doc/Pack",
  "Doc/Pack Code",
  "Koli",
  "Volume",
  "Weight",
  "Name",
  "Address",
  "Phone",
  "Email",
  "Name",
  "Address",
  "Phone",
  "Isi Barang",
  "Keterangan",
  "Asuransi (Y/N)",
  "Nilai Barang",
  "Asuransi (%)",
  "Biaya Lain",
  "Biaya Packing",
  "Biaya Pickup",
  "Jenis Pembayaran",
  "Jenis Pembayaran Code",
  "",
  "Connote No.",
  "Connote-Koli",
  "Panjang",
  "Lebar",
  "Tinggi",
  "Actual Weight",
] as const;
export const AWB_IMPORT_MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 200;
/** Rows read from the sheet: AWB rows plus one dimension row per koli. */
const MAX_SHEET_ROWS = 5000;
/** XLSX is a ZIP ("PK\x03\x04"); XLS is an OLE file (D0 CF 11 E0). */
const isExcelFile = (b: Uint8Array) =>
  (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) ||
  (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0);

const text = (v: unknown) => {
  const t = v === undefined || v === null ? "" : String(v).trim();
  // The provider file keeps formula errors in unused rows.
  return t.startsWith("#N/A") ? "" : t;
};
const invalid = (message: string): never => {
  throw new IdentityError("INVALID_IMPORT", 400, message);
};
function dateText(v: unknown) {
  if (typeof v === "number") {
    const d = XLSX.SSF.parse_date_code(v);
    return d
      ? `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`
      : "";
  }
  return text(v);
}
/** "0" and empty both mean "not given" for codes and money. */
const optional = (v: unknown) => {
  const t = text(v);
  return t === "" || Number(t) === 0 ? undefined : t;
};

export type AwbImportRow = {
  line: number;
  customerId?: string;
  input: Record<string, unknown>;
};

/** One problem in the file: the Excel row and column, and a short reason. */
export type AwbImportIssue = {
  line: number;
  column: string;
  header: string;
  message: string;
};

export type AwbImportResult = {
  created: number;
  issues: AwbImportIssue[];
};

/** Excel column letter for a 0-based index: 0 = A, 25 = Z, 26 = AA. */
export function columnLetter(index: number) {
  let n = index + 1;
  let letters = "";
  while (n > 0) {
    const rest = (n - 1) % 26;
    letters = String.fromCharCode(65 + rest) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

const COL = {
  connote: 0,
  doNo: 1,
  date: 2,
  pickupCourier: 4,
  origin: 6,
  destination: 8,
  customer: 10,
  mode: 12,
  service: 14,
  goods: 16,
  koli: 17,
  volume: 18,
  weight: 19,
  senderName: 20,
  senderAddress: 21,
  senderPhone: 22,
  receiverName: 24,
  receiverAddress: 25,
  receiverPhone: 26,
  description: 27,
  remarks: 28,
  insured: 29,
  goodsValue: 30,
  insurancePercent: 31,
  otherFee: 32,
  packingFee: 33,
  pickupFee: 34,
  costType: 36,
  length: 40,
  width: 41,
  height: 42,
} as const;

/** Schema field (internal name) -> column that holds it. */
const FIELD_COLUMN: Record<string, number> = {
  awbNo: COL.connote,
  doNo: COL.doNo,
  transactionDate: COL.date,
  pickupCourierId: COL.pickupCourier,
  originBranchId: COL.origin,
  destinationBranchId: COL.destination,
  customerId: COL.customer,
  transportModeId: COL.mode,
  deliveryServiceId: COL.service,
  goodsTypeId: COL.goods,
  koli: COL.koli,
  volume: COL.volume,
  kilo: COL.weight,
  senderName: COL.senderName,
  senderAddress: COL.senderAddress,
  senderPhone: COL.senderPhone,
  receiverName: COL.receiverName,
  receiverAddress: COL.receiverAddress,
  receiverPhone: COL.receiverPhone,
  description: COL.description,
  remarks: COL.remarks,
  insured: COL.insured,
  goodsValue: COL.goodsValue,
  insuranceFee: COL.insurancePercent,
  otherFee: COL.otherFee,
  packingFee: COL.packingFee,
  pickupFee: COL.pickupFee,
  costTypeId: COL.costType,
};

/** Labels from required-fields.ts -> column that must be filled. */
const REQUIRED_COLUMN: Record<string, number> = {
  Asal: COL.origin,
  Tujuan: COL.destination,
  "Nama Pengirim": COL.senderName,
  "Nama Penerima": COL.receiverName,
  "Alamat Penerima": COL.receiverAddress,
  "No. Telp Penerima": COL.receiverPhone,
  Layanan: COL.service,
  Pembayaran: COL.costType,
  "Koli (minimal 1)": COL.koli,
  "Berat (Kg)": COL.weight,
};

/** Sort key for a column letter: A < Z < AA. Empty (whole row) sorts first. */
const letterOrder = (letters: string) =>
  [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);

/** Repeated provider headers ("Name", "Connote No.") named by their group. */
const HEADER_GROUP: Record<number, string> = {
  20: "Pengirim",
  21: "Pengirim",
  22: "Pengirim",
  23: "Pengirim",
  24: "Penerima",
  25: "Penerima",
  26: "Penerima",
  38: "Dimensi",
};
export function headerOf(column: number) {
  const group = HEADER_GROUP[column];
  return group ? `${group}: ${AWB_COLUMNS[column]}` : AWB_COLUMNS[column];
}

/** Records one problem; a row keeps only its first problem per column. */
function addIssue(
  issues: AwbImportIssue[],
  line: number,
  column: number,
  message: string,
) {
  const letter = columnLetter(column);
  if (issues.some((i) => i.line === line && i.column === letter)) return;
  issues.push({ line, column: letter, header: headerOf(column), message });
}

export function parseAwbFile(bytes: Uint8Array): {
  rows: AwbImportRow[];
  issues: AwbImportIssue[];
} {
  if (!isExcelFile(bytes)) invalid("File bukan Excel (.xlsx atau .xls).");
  let rows: unknown[][] = [];
  let tooLong = false;
  try {
    // Only the first sheet is read (the Keterangan sheet can hold thousands
    // of codes), with a row cap and without formulas or HTML.
    const book = XLSX.read(bytes, {
      type: "array",
      sheets: 0,
      sheetRows: MAX_SHEET_ROWS + 1,
      cellFormula: false,
      cellHTML: false,
      cellText: false,
      cellStyles: false,
    });
    const sheet = book.Sheets[book.SheetNames[0]];
    const full = sheet?.["!fullref"] ?? sheet?.["!ref"];
    tooLong = !!full && XLSX.utils.decode_range(full).e.r >= MAX_SHEET_ROWS;
    rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
  } catch {
    invalid("File Excel tidak terbaca.");
  }
  if (tooLong)
    invalid(
      `File terlalu panjang. Maksimal ${MAX_SHEET_ROWS} baris termasuk tabel dimensi.`,
    );
  const headerAt = rows
    .slice(0, 10)
    .findIndex(
      (r) =>
        text(r?.[0]) === AWB_COLUMNS[0] &&
        AWB_COLUMNS.slice(0, 37).every((c, i) => text(r[i]) === c),
    );
  if (headerAt < 0)
    invalid("Judul kolom tidak ditemukan. Gunakan Template Import.");
  const body = rows.slice(headerAt + 1);

  // Right-hand table: one row per koli.
  const dimensions = new Map<string, Record<string, string>[]>();
  for (const r of body) {
    const awb = text(r?.[38]).toUpperCase();
    const [length, width, height, kilo] = [40, 41, 42, 43].map((i) =>
      text(r?.[i]),
    );
    if (awb && [length, width, height].every((v) => Number(v) > 0))
      dimensions.set(awb, [
        ...(dimensions.get(awb) ?? []),
        { length, width, height, kilo: kilo || "0" },
      ]);
  }

  const result: AwbImportRow[] = [];
  const issues: AwbImportIssue[] = [];
  const seen = new Set<string>();
  for (const [index, r] of body.entries()) {
    if (!r || (!text(r[0]) && !text(r[6]) && !text(r[24]))) continue;
    const line = headerAt + index + 2;
    const awbNo = text(r[0]);
    if (awbNo) {
      if (seen.has(awbNo.toUpperCase()))
        addIssue(
          issues,
          line,
          COL.connote,
          `Connote No. ${awbNo} ganda di file.`,
        );
      seen.add(awbNo.toUpperCase());
    }
    const date = dateText(r[2]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
      addIssue(
        issues,
        line,
        COL.date,
        "Tanggal harus YYYY-MM-DD, contoh 2026-11-27.",
      );
    const goodsValue = optional(r[30]);
    const percent = Number(text(r[31])) || 0;
    const insured = text(r[29]).toUpperCase() === "Y";
    const rowsForAwb = dimensions.get(awbNo.toUpperCase());
    result.push({
      line,
      customerId: optional(r[10]),
      input: {
        ...(awbNo ? { awbNo } : { autoAwb: true }),
        doNo: text(r[1]) || undefined,
        transactionDate: date,
        pickupCourierId: optional(r[4]),
        originBranchId: optional(r[6]),
        destinationBranchId: optional(r[8]),
        transportModeId: optional(r[12]),
        deliveryServiceId: optional(r[14]),
        goodsTypeId: optional(r[16]),
        koli: optional(r[17]),
        volume: optional(r[18]),
        kilo: optional(r[19]),
        senderName: text(r[20]) || undefined,
        senderAddress: text(r[21]) || undefined,
        senderPhone: text(r[22]) || undefined,
        receiverName: text(r[24]) || undefined,
        receiverAddress: text(r[25]) || undefined,
        receiverPhone: text(r[26]) || undefined,
        description: text(r[27]) || undefined,
        remarks: text(r[28]) || undefined,
        insured: insured ? "Y" : "N",
        goodsValue,
        insuranceFee:
          insured && goodsValue && percent > 0
            ? ((Number(goodsValue) * percent) / 100).toFixed(2)
            : undefined,
        otherFee: optional(r[32]),
        packingFee: optional(r[33]),
        pickupFee: optional(r[34]),
        costTypeId: optional(r[36]),
        ...(rowsForAwb ? { dimensionRows: JSON.stringify(rowsForAwb) } : {}),
      },
    });
    if (result.length > MAX_ROWS) invalid(`Maksimal ${MAX_ROWS} AWB per file.`);
  }
  if (!result.length) invalid("File tidak berisi data.");
  return { rows: result, issues };
}

const SAVE_TIMEOUT_MS = 30_000;
/**
 * Imports saving at the same time in one server process. Each save holds a
 * database connection for the whole file, so the rest of the app keeps the
 * other connections of the pool (pg default: 10). Others wait their turn.
 */
const MAX_PARALLEL_SAVES = 3;
const SLOT_WAIT_MS = 20_000;
/** Advisory lock namespace ("AWBI"): one import per account at a time. */
const IMPORT_LOCK = 0x41574249;
const busy = (message: string) =>
  new IdentityError("IMPORT_BUSY", 409, message);

let runningSaves = 0;
const waitingSaves: (() => void)[] = [];
/** Waits for a save slot; the returned function frees it (once). */
export function acquireSaveSlot(): Promise<() => void> {
  let freed = false;
  const release = () => {
    if (freed) return;
    freed = true;
    const next = waitingSaves.shift();
    if (next) next();
    else runningSaves--;
  };
  if (runningSaves < MAX_PARALLEL_SAVES) {
    runningSaves++;
    return Promise.resolve(release);
  }
  return new Promise((resolve, reject) => {
    const go = () => {
      clearTimeout(timer);
      resolve(release);
    };
    const timer = setTimeout(() => {
      const at = waitingSaves.indexOf(go);
      if (at >= 0) waitingSaves.splice(at, 1);
      reject(
        busy("Server sedang memproses banyak import. Coba lagi sebentar lagi."),
      );
    }, SLOT_WAIT_MS);
    waitingSaves.push(go);
  });
}

class RowSaveError extends Error {
  constructor(
    readonly line: number,
    readonly cause: unknown,
  ) {
    super("row save failed");
  }
}

/** Short reason for a row that could not be saved; the import is rolled back. */
function saveMessage(error: unknown): string {
  if (error instanceof IdentityError && error.code === "FORBIDDEN_BRANCH")
    return "Cabang atau master di luar hak akses Anda. Semua baris dibatalkan.";
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  )
    return "Connote sudah dipakai oleh import lain. Semua baris dibatalkan.";
  const code = error instanceof Error ? error.message : "";
  if (code === "VALIDATION_MASTER_NOT_FOUND")
    return "Kode master tidak aktif atau tidak ditemukan. Semua baris dibatalkan.";
  if (
    code.startsWith("VALIDATION_DIMENSION") ||
    code === "VALIDATION_MODE_DIVIDER"
  )
    return "Dimensi atau pembagi Moda tidak valid. Semua baris dibatalkan.";
  return "Tidak bisa disimpan. Semua baris dibatalkan.";
}

/**
 * All-or-nothing: every row is checked first. If any problem exists, nothing
 * is written and the list of problems (row, column, reason) is returned.
 */
export async function importAwbs(
  actor: AccessActor,
  bytes: Uint8Array,
): Promise<AwbImportResult> {
  assertPermission(actor, "create", "transaction");
  const { rows, issues } = parseAwbFile(bytes);

  // Every code in the file is looked up once per master, with the same
  // rules the save step applies, so a bad code is reported before saving.
  const codes = (field: string) => [
    ...new Set(
      rows.flatMap((r) => {
        const value = Number(
          field === "customerId" ? r.customerId : r.input[field],
        );
        return Number.isSafeInteger(value) && value > 0 ? [value] : [];
      }),
    ),
  ];
  const byId = async <T extends { id: number }>(
    ids: number[],
    find: (ids: number[]) => Promise<T[]>,
  ) => new Map(ids.length ? (await find(ids)).map((x) => [x.id, x]) : []);
  // Same branch scope as createTransaction for couriers and customers.
  const scope = isAdministrator(actor)
    ? {}
    : {
        OR: [{ branchId: { in: actor.branchIds } }, { branchId: null }],
      };
  const active = { deletedAt: null, status: "ACTIVE" as const };
  const pick = { id: true } as const;
  const [branches, customers, couriers, modes, services, goods, costs] =
    await Promise.all([
      byId(
        [
          ...new Set([
            ...codes("originBranchId"),
            ...codes("destinationBranchId"),
          ]),
        ],
        (ids) =>
          prisma.branch.findMany({
            where: { id: { in: ids }, deletedAt: null },
            select: pick,
          }),
      ),
      byId(codes("customerId"), (ids) =>
        prisma.customer.findMany({
          where: { id: { in: ids }, deletedAt: null, ...scope },
          select: { id: true, name: true, address: true, phone: true },
        }),
      ),
      byId(codes("pickupCourierId"), (ids) =>
        prisma.courier.findMany({
          where: { id: { in: ids }, deletedAt: null, ...scope },
          select: pick,
        }),
      ),
      byId(codes("transportModeId"), (ids) =>
        prisma.transportMode.findMany({
          where: { id: { in: ids }, ...active },
          select: { id: true, divider: true },
        }),
      ),
      byId(codes("deliveryServiceId"), (ids) =>
        prisma.deliveryService.findMany({
          where: { id: { in: ids }, ...active },
          select: pick,
        }),
      ),
      byId(codes("goodsTypeId"), (ids) =>
        prisma.goodsType.findMany({
          where: { id: { in: ids }, ...active },
          select: pick,
        }),
      ),
      byId(codes("costTypeId"), (ids) =>
        prisma.costType.findMany({
          where: { id: { in: ids }, ...active },
          select: pick,
        }),
      ),
    ]);
  const MASTER_CHECKS: [string, Map<number, unknown>, number, string][] = [
    ["originBranchId", branches, COL.origin, "Kode cabang tidak ditemukan."],
    [
      "destinationBranchId",
      branches,
      COL.destination,
      "Kode cabang tidak ditemukan.",
    ],
    [
      "pickupCourierId",
      couriers,
      COL.pickupCourier,
      "Kode kurir tidak ditemukan atau di luar cabang Anda.",
    ],
    [
      "transportModeId",
      modes,
      COL.mode,
      "Kode moda tidak ditemukan atau tidak aktif.",
    ],
    [
      "deliveryServiceId",
      services,
      COL.service,
      "Kode service tidak ditemukan atau tidak aktif.",
    ],
    [
      "goodsTypeId",
      goods,
      COL.goods,
      "Kode Doc/Pack tidak ditemukan atau tidak aktif.",
    ],
    [
      "costTypeId",
      costs,
      COL.costType,
      "Kode jenis pembayaran tidak ditemukan atau tidak aktif.",
    ],
  ];

  const ready: { line: number; data: CreateTransactionInput }[] = [];
  for (const row of rows) {
    const flag = (column: number, message: string) =>
      addIssue(issues, row.line, column, message);
    const input = { ...row.input };
    if (row.customerId) {
      const customer = customers.get(Number(row.customerId));
      if (!customer)
        flag(
          COL.customer,
          `Customer Code ${row.customerId} tidak ditemukan atau di luar cabang Anda.`,
        );
      input.customerId = row.customerId;
      input.senderName ??= customer?.name;
      input.senderAddress ??= customer?.address ?? undefined;
      input.senderPhone ??= customer?.phone ?? undefined;
    }
    const defined = Object.fromEntries(
      Object.entries(input).filter(([, v]) => v !== undefined),
    );
    if (defined.dimensionRows) {
      // A divider that is not a positive number (e.g. a TBD master value)
      // cannot price dimensions; report the Moda column, not the sizes.
      const divider = modes.get(Number(defined.transportModeId))?.divider;
      if (!(Number(divider) > 0))
        flag(
          COL.mode,
          "Moda ini tidak punya pembagi volume angka, dimensi tidak bisa dihitung.",
        );
      else
        try {
          calculateDimensionTotals(
            JSON.parse(String(defined.dimensionRows)) as DimensionRowInput,
            divider,
            Number(defined.koli),
          );
        } catch (error) {
          const code = error instanceof Error ? error.message : "";
          if (code === "VALIDATION_DIMENSION_KOLI")
            flag(COL.koli, "Jumlah baris dimensi harus sama dengan Koli.");
          else
            flag(COL.length, "Panjang, lebar, dan tinggi harus diisi semua.");
        }
    }
    const raw = Object.fromEntries(
      Object.entries(defined).map(([k, v]) => [k, String(v)]),
    );
    for (const label of missingAwbFields(raw))
      flag(REQUIRED_COLUMN[label] ?? COL.connote, "Wajib diisi.");
    // Unknown codes first, so the reason shown is "tidak ditemukan".
    for (const [field, found, column, message] of MASTER_CHECKS) {
      const id = Number(defined[field]);
      if (
        defined[field] !== undefined &&
        Number.isSafeInteger(id) &&
        !found.has(id)
      )
        flag(column, message);
    }
    for (const [field, column] of [
      ["originBranchId", COL.origin],
      ["destinationBranchId", COL.destination],
    ] as const) {
      const value = defined[field];
      if (value !== undefined && !permitsBranch(actor, Number(value)))
        flag(column, "Cabang ini di luar hak akses Anda.");
    }
    const parsed = createTransactionSchema.safeParse(defined);
    if (parsed.success) {
      ready.push({ line: row.line, data: parsed.data });
    } else {
      for (const error of parsed.error.issues) {
        const field = String(error.path[0] ?? "");
        flag(FIELD_COLUMN[field] ?? COL.connote, "Isi tidak valid.");
      }
    }
  }

  const awbNos = ready.flatMap((r) => (r.data.awbNo ? [r.data.awbNo] : []));
  if (awbNos.length) {
    const used = await prisma.transaction.findMany({
      where: { awbNo: { in: awbNos } },
      select: { awbNo: true },
    });
    const usedSet = new Set(used.map((u) => u.awbNo));
    for (const r of ready)
      if (r.data.awbNo && usedSet.has(r.data.awbNo))
        addIssue(
          issues,
          r.line,
          COL.connote,
          `Connote No. ${r.data.awbNo} sudah dipakai.`,
        );
  }

  if (issues.length) {
    return {
      created: 0,
      issues: [...issues].sort(
        (a, b) =>
          a.line - b.line || letterOrder(a.column) - letterOrder(b.column),
      ),
    };
  }

  // The whole file is one transaction: a failing row rolls back every AWB.
  let created = 0;
  const release = await acquireSaveSlot();
  try {
    await prisma.$transaction(
      async (tx) => {
        // One import per account at a time, across server instances; a
        // double submit cannot create the auto-numbered AWBs twice.
        const [lock] = await tx.$queryRaw<{ ok: boolean }[]>`
          SELECT pg_try_advisory_xact_lock(${IMPORT_LOCK}::int, ${actor.id}::int) AS ok`;
        if (!lock?.ok)
          throw busy(
            "Import lain dari akun Anda masih diproses. Tunggu sampai selesai, lalu cek daftar AWB sebelum mengunggah ulang.",
          );
        for (const row of ready) {
          try {
            const result = await createTransaction(row.data, actor, { tx });
            if (result.created) created++;
          } catch (error) {
            throw new RowSaveError(row.line, error);
          }
        }
      },
      { timeout: SAVE_TIMEOUT_MS, maxWait: 10_000 },
    );
  } catch (error) {
    if (error instanceof RowSaveError) {
      return {
        created: 0,
        issues: [
          {
            line: error.line,
            column: "",
            header: "",
            message: saveMessage(error.cause),
          },
        ],
      };
    }
    throw error;
  } finally {
    release();
  }
  return { created, issues: [] };
}

const NEED = "Wajib";
const MAYBE = "Opsional";
const AWB_GUIDE: GuideColumn[] = [
  {
    name: "Connote No.",
    need: MAYBE,
    format: "Teks, unik",
    note: "Nomor AWB. Kosong = nomor dibuat otomatis. Tidak boleh sama dengan AWB yang sudah ada atau baris lain.",
  },
  {
    name: "DO / Reff",
    need: MAYBE,
    format: "Teks",
    note: "Nomor referensi pelanggan.",
  },
  {
    name: "Tanggal",
    need: NEED,
    format: "YYYY-MM-DD",
    note: "Contoh 2026-11-27.",
  },
  {
    name: "Pickup BY / Pickup Kode",
    need: MAYBE,
    format: "Angka",
    note: "Kode kurir penjemput. 0 = diantar ke kantor.",
  },
  {
    name: "Origin / Origin Code",
    need: NEED,
    format: "Angka",
    note: "Kode cabang asal (daftar Cabang).",
  },
  {
    name: "Destination / Destination Code",
    need: NEED,
    format: "Angka",
    note: "Kode cabang tujuan (daftar Cabang).",
  },
  {
    name: "Customer / Customer Code",
    need: MAYBE,
    format: "Angka",
    note: "Kode customer. Kosong untuk cashsales.",
  },
  {
    name: "Moda / Moda Code",
    need: MAYBE,
    format: "Angka",
    note: "Kode moda (daftar Moda).",
  },
  {
    name: "Service / Service Code",
    need: NEED,
    format: "Angka",
    note: "Kode layanan (daftar Service).",
  },
  {
    name: "Doc/Pack / Doc/Pack Code",
    need: MAYBE,
    format: "Angka",
    note: "Kode jenis barang (daftar Doc/Pack).",
  },
  {
    name: "Koli",
    need: NEED,
    format: "Angka bulat, minimal 1",
    note: "Jumlah koli.",
  },
  { name: "Volume", need: MAYBE, format: "Angka", note: "Volume total." },
  {
    name: "Weight",
    need: NEED,
    format: "Angka lebih dari 0",
    note: "Berat dalam kg.",
  },
  {
    name: "Pengirim: Name",
    need: "Wajib jika Customer Code kosong",
    format: "Teks",
    note: "Kolom ke-21. Jika Customer Code diisi, nama diambil dari customer.",
  },
  {
    name: "Pengirim: Address, Phone, Email",
    need: MAYBE,
    format: "Teks",
    note: "Kolom ke-22 sampai 24.",
  },
  {
    name: "Penerima: Name, Address, Phone",
    need: NEED,
    format: "Teks",
    note: "Kolom ke-25 sampai 27.",
  },
  {
    name: "Isi Barang / Keterangan",
    need: MAYBE,
    format: "Teks",
    note: "Isi barang dan catatan.",
  },
  {
    name: "Asuransi (Y/N)",
    need: MAYBE,
    format: "Y atau N",
    note: "Kosong dianggap N.",
  },
  {
    name: "Nilai Barang",
    need: MAYBE,
    format: "Angka",
    note: "Nilai barang untuk asuransi.",
  },
  {
    name: "Asuransi (%)",
    need: MAYBE,
    format: "Angka",
    note: "Dipakai hanya jika Asuransi Y dan Nilai Barang terisi.",
  },
  {
    name: "Biaya Lain / Packing / Pickup",
    need: MAYBE,
    format: "Angka tanpa titik ribuan",
    note: "Contoh 15000.",
  },
  {
    name: "Jenis Pembayaran / Code",
    need: NEED,
    format: "Angka",
    note: "Kode pembayaran (daftar Jenis Pembayaran).",
  },
  {
    name: "Connote No., Connote-Koli, Panjang, Lebar, Tinggi, Actual Weight",
    need: MAYBE,
    format: "Teks dan angka",
    note: "Tabel dimensi di kanan: satu baris per koli, Connote No. harus sama dengan AWB di tabel kiri.",
  },
];

/** Pickup BY name for Pickup Kode 0 (customer brings the goods). */
const PICKUP_AT_OFFICE = "Delivery to Office";

/** Template with the provider's two sheets; codes come from LMS masters. */
export async function awbTemplate(actor: AccessActor) {
  assertPermission(actor, "create", "transaction");
  const active = { deletedAt: null, status: "ACTIVE" as const };
  const pick = { id: true, name: true } as const;
  const order = { name: "asc" as const };
  const [branches, modes, services, goods, costs, couriers, customers] =
    await Promise.all([
      prisma.branch.findMany({ where: active, select: pick, orderBy: order }),
      prisma.transportMode.findMany({
        where: active,
        select: pick,
        orderBy: order,
      }),
      prisma.deliveryService.findMany({
        where: active,
        select: pick,
        orderBy: order,
      }),
      prisma.goodsType.findMany({
        where: active,
        select: pick,
        orderBy: order,
      }),
      prisma.costType.findMany({ where: active, select: pick, orderBy: order }),
      prisma.courier.findMany({ where: active, select: pick, orderBy: order }),
      prisma.customer.findMany({
        where: { deletedAt: null, ...readable(actor) },
        select: pick,
        orderBy: order,
        take: 5000,
      }),
    ]);
  // Sample row: each name is the dropdown label of the code next to it.
  const label = (list: { id: number; name: string }[], at: number) =>
    nameLabels(list)[at] ?? "";
  const book = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    [...AWB_COLUMNS],
    [
      "CONTOH001",
      "REF-1",
      "2026-11-27",
      PICKUP_AT_OFFICE,
      0,
      label(branches, 0),
      branches[0]?.id ?? "",
      label(branches, 1),
      branches[1]?.id ?? "",
      "",
      "",
      label(modes, 0),
      modes[0]?.id ?? "",
      label(services, 0),
      services[0]?.id ?? "",
      label(goods, 0),
      goods[0]?.id ?? "",
      1,
      0,
      1,
      "Nama Pengirim",
      "Alamat Pengirim",
      "0800000000",
      "",
      "Nama Penerima",
      "Alamat Penerima",
      "0800000001",
      "Isi barang",
      "Keterangan",
      "N",
      0,
      0,
      0,
      0,
      0,
      label(costs, 0),
      costs[0]?.id ?? "",
      "",
      "CONTOH001",
      "CONTOH001-1",
      0,
      0,
      0,
      1,
    ],
  ]);
  sheet["!cols"] = AWB_COLUMNS.map(() => ({ wch: 16 }));
  XLSX.utils.book_append_sheet(book, sheet, "Import AWB");
  appendGuideSheets(
    book,
    {
      title: "Petunjuk Import AWB",
      purpose:
        "Membuat banyak AWB sekaligus dari satu file Excel. Setiap baris menjadi satu AWB.",
      steps: [
        "Isi sheet Import AWB mulai dari baris di bawah judul kolom. Baris contoh boleh diganti atau dihapus.",
        "Pilih nama dari dropdown di kolom Pickup BY, Origin, Destination, Customer, Moda, Service, Doc/Pack, dan Jenis Pembayaran; kolom Code di sebelahnya terisi otomatis. Bisa juga mengetik kode langsung di kolom Code (daftar di sheet Keterangan).",
        "Satu AWB satu baris. Untuk dimensi per koli, isi tabel di kanan (kolom Connote No. sampai Actual Weight), satu baris per koli.",
        "Simpan sebagai .xlsx lalu unggah di halaman Import AWB. Jangan mengubah judul kolom.",
      ],
      columns: AWB_GUIDE,
      data: [
        master(
          "courier",
          "Kolom Pickup BY / Pickup Kode: siapa yang menjemput barang.",
        ),
        master("cabang", "Origin dan Destination: cabang asal dan tujuan AWB."),
        master(
          "customer",
          "Customer Code: pemilik kiriman. Data pengirim kosong diisi dari customer.",
        ),
        master("moda", "Moda Code: darat, udara atau laut."),
        master("service", "Service Code: jenis layanan pengiriman."),
        master("goods", "Doc/Pack Code: dokumen atau paket."),
        master("cost", "Jenis Pembayaran Code: cara bayar AWB."),
      ],
      related: [
        "AWB tersimpan berstatus Open, tampil di On Site Outbound cabang asal dan On Site Inbound cabang tujuan, dan bisa dilacak di Cek Resi.",
        "Alur berikutnya: AWB dimasukkan ke Manifest, lalu Lembar Pengantaran (DRS), hasil antar lewat DRS, Scan AWB atau Import Status, POD Kembali, lalu Invoice.",
        "Grand Total kosong karena file tidak membawa tarif, jadi omset, laporan pendapatan dan invoice AWB ini belum bernilai sampai harganya diisi.",
        "Mengubah atau menghapus AWB setelah import lewat Persetujuan Edit/delete AWB.",
      ],
      rules: [
        `Maksimal ${MAX_ROWS} AWB per file dan ${AWB_IMPORT_MAX_BYTES / 1024 / 1024} MB.`,
        "Satu baris salah membatalkan seluruh file dan tidak ada AWB yang tersimpan. Daftar kesalahan menyebut baris dan kolom.",
        "Customer Code boleh kosong. Jika diisi, nama, alamat, dan telepon pengirim diambil dari customer kecuali kolom pengirim diisi.",
        "Tarif tidak ada di file, jadi Grand Total tetap kosong dan diisi lewat proses lain.",
        "Pickup Kode 0 berarti pelanggan mengantar ke kantor.",
      ],
    },
    [
      {
        title: "Cabang",
        usedBy: "Origin Code, Destination Code",
        items: branches,
      },
      { title: "Customer", usedBy: "Customer Code", items: customers },
      { title: "Moda", usedBy: "Moda Code", items: modes },
      { title: "Service", usedBy: "Service Code", items: services },
      { title: "Doc/Pack", usedBy: "Doc/Pack Code", items: goods },
      {
        title: "Jenis Pembayaran",
        usedBy: "Jenis Pembayaran Code",
        items: costs,
      },
      {
        title: "Pickup BY (kurir)",
        usedBy: "Pickup Kode (0 = antar ke kantor)",
        items: couriers,
      },
    ],
  );
  // The dropdowns sit on the name columns (Origin, Moda, ...); a formula
  // writes the code into the Code column next to it, which the import reads.
  // One AWB per row, so the first MAX_ROWS rows below the header.
  const rows: [number, number] = [2, MAX_ROWS + 1];
  return writeWithDropdowns(book, "Import AWB", [
    byName(COL.pickupCourier - 1, COL.pickupCourier, rows, "Pickup BY", [
      { id: 0, name: PICKUP_AT_OFFICE },
      ...couriers,
    ]),
    byName(COL.origin - 1, COL.origin, rows, "Cabang", branches),
    byName(COL.destination - 1, COL.destination, rows, "Cabang", branches),
    byName(COL.customer - 1, COL.customer, rows, "Customer", customers),
    byName(COL.mode - 1, COL.mode, rows, "Moda", modes),
    byName(COL.service - 1, COL.service, rows, "Service", services),
    byName(COL.goods - 1, COL.goods, rows, "Doc/Pack", goods),
    {
      column: COL.insured,
      rows,
      title: "Asuransi",
      values: ["Y", "N"],
      style: "warning",
    },
    byName(COL.costType - 1, COL.costType, rows, "Jenis Pembayaran", costs),
  ]);
}
