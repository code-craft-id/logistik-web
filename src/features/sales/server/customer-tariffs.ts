import "server-only";

import * as XLSX from "xlsx";
import type { AccessActor } from "@/features/identity/permissions";
import {
  assertPermission,
  IdentityError,
} from "@/features/identity/server/access";
import { prisma } from "@/lib/db";
import {
  readBoundedWorkbook,
  SHEET_TOO_LONG,
  sheetWasCut,
} from "@/lib/excel/bounded-read";
import {
  byCode,
  byName,
  codeOf,
  writeWithDropdowns,
} from "@/lib/excel/dropdowns";
import { master } from "@/lib/excel/guide-data";
import { appendGuideSheets } from "@/lib/excel/template-guide";
import { readable, writableBranch } from "./parties";

/**
 * Template Import Tarif Customers with the provider's columns (owner supplied
 * 2026-11-27) for Tarif/Kg, Tarif/Koli and Trucking. For trucking, Service ID
 * is an LMS trucking type. Tujuan is an LMS branch. In the provider file the id of Asal sits
 * in column H although its header reads the other way round.
 */
export type TariffPricing = "KG" | "KOLI" | "TRUCKING";
export const tariffPricing = (v: unknown): TariffPricing =>
  v === "KOLI" || v === "TRUCKING" ? v : "KG";
export const tariffLabel = {
  KG: "Tarif/Kg",
  KOLI: "Tarif/Koli",
  TRUCKING: "Trucking",
} as const;

const lead = [
  "Unique",
  "ID Customer",
  "Service",
  "Service ID",
  "Moda By",
  "Moda ID",
  "Asal Code (Branch Office)",
  "Asal (Branch Office)",
  "Tujuan",
  "Tujuan Code",
];
export const tariffColumns = (pricing: TariffPricing) =>
  pricing === "KG"
    ? [...lead, "MinKg", "Tarif Pertama", "Tarif Selanjutnya", "Lead Time"]
    : [
        ...lead,
        pricing === "KOLI" ? "Tarif Koli" : "Tarif Trucking",
        "Lead Time",
      ];

export const TARIFF_IMPORT_MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 1000;
const invalid = (message: string): never => {
  throw new IdentityError("INVALID_IMPORT", 400, message);
};
const text = (v: unknown) => {
  const t = v === undefined || v === null ? "" : String(v).trim();
  return t.startsWith("#N/A") ? "" : t;
};

export function parseTariffFile(bytes: Uint8Array, pricing: TariffPricing) {
  let rows: unknown[][] = [];
  let cut = false;
  try {
    const book = readBoundedWorkbook(bytes);
    const sheet = book.Sheets[book.SheetNames[0]];
    cut = sheetWasCut(sheet);
    rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
  } catch {
    invalid("File Excel tidak terbaca.");
  }
  if (cut) invalid(SHEET_TOO_LONG);
  const columns = tariffColumns(pricing);
  const headerAt = rows
    .slice(0, 10)
    .findIndex((r) => columns.every((c, i) => text(r?.[i]) === c));
  if (headerAt < 0)
    invalid(`Judul kolom tidak cocok dengan Template ${tariffLabel[pricing]}.`);
  const seen = new Set<number>();
  const result = [];
  for (const [index, r] of rows.slice(headerAt + 1).entries()) {
    if (!r || (!text(r[0]) && !text(r[1]))) continue;
    const line = headerAt + index + 2;
    const whole = (i: number) => {
      const t = codeOf(text(r[i]));
      if (!/^[1-9]\d{0,8}$/.test(t))
        invalid(`Baris ${line}: ${columns[i]} harus angka bulat.`);
      return Number(t);
    };
    const money = (i: number) => {
      const t = text(r[i]);
      if (!/^\d{1,12}(\.\d{1,2})?$/.test(t))
        invalid(`Baris ${line}: ${columns[i]} harus angka.`);
      return t;
    };
    const days = columns.length - 1;
    const item = {
      line,
      uniqueNo: whole(0),
      customerId: whole(1),
      deliveryServiceId: pricing === "TRUCKING" ? null : whole(3),
      truckingTypeId: pricing === "TRUCKING" ? whole(3) : null,
      transportModeId: whole(5),
      originBranchId: whole(7),
      destinationBranchId: whole(9),
      minWeight: pricing === "KG" ? money(10) : null,
      price: money(pricing === "KG" ? 11 : 10),
      nextPrice: pricing === "KG" ? money(12) : null,
      leadTimeDays: text(r[days]) ? whole(days) : null,
    };
    if (seen.has(item.uniqueNo))
      invalid(`Baris ${line}: Unique ${item.uniqueNo} ganda di file.`);
    seen.add(item.uniqueNo);
    result.push(item);
    if (result.length > MAX_ROWS)
      invalid(`Maksimal ${MAX_ROWS} baris per file.`);
  }
  if (!result.length) invalid("File tidak berisi data.");
  return result;
}

const live = { deletedAt: null };

/** All rows or none; an existing Unique is updated. */
export async function importCustomerTariffs(
  actor: AccessActor,
  pricing: TariffPricing,
  bytes: Uint8Array,
) {
  assertPermission(actor, "update", "customer");
  const rows = parseTariffFile(bytes, pricing);
  const ids = (key: keyof (typeof rows)[number]) => ({
    id: { in: [...new Set(rows.map((r) => Number(r[key])))] },
    ...live,
  });
  return prisma.$transaction(
    async (tx) => {
      const select = { id: true } as const;
      const [customers, services, modes, branches, existing] =
        await Promise.all([
          tx.customer.findMany({
            where: ids("customerId"),
            select: { id: true, branchId: true },
          }),
          (pricing === "TRUCKING"
            ? tx.truckingType
            : (tx.deliveryService as unknown as typeof tx.truckingType)
          ).findMany({
            where: ids(
              pricing === "TRUCKING" ? "truckingTypeId" : "deliveryServiceId",
            ),
            select,
          }),
          tx.transportMode.findMany({
            where: ids("transportModeId"),
            select,
          }),
          tx.branch.findMany({
            where: {
              ...live,
              id: {
                in: rows.flatMap((r) => [
                  r.originBranchId,
                  r.destinationBranchId,
                ]),
              },
            },
            select,
          }),
          tx.customerTariff.findMany({
            where: { pricing, uniqueNo: { in: rows.map((r) => r.uniqueNo) } },
            select: {
              uniqueNo: true,
              customer: { select: { branchId: true } },
            },
          }),
        ]);
      const branchOf = new Map(customers.map((c) => [c.id, c.branchId]));
      const known = (list: { id: number }[]) => new Set(list.map((x) => x.id));
      const [service, mode, branch] = [services, modes, branches].map(known);
      // A Unique may not move another branch's tariff to this actor.
      for (const row of existing) writableBranch(actor, row.customer.branchId);
      for (const { line, ...data } of rows) {
        const missing = !branchOf.has(data.customerId)
          ? "ID Customer"
          : !service.has(Number(data.deliveryServiceId ?? data.truckingTypeId))
            ? "Service ID"
            : !mode.has(data.transportModeId)
              ? "Moda ID"
              : !branch.has(data.originBranchId)
                ? "Asal"
                : !branch.has(data.destinationBranchId)
                  ? "Tujuan Code"
                  : null;
        if (missing) invalid(`Baris ${line}: ${missing} tidak ditemukan.`);
        writableBranch(actor, branchOf.get(data.customerId));
        await tx.customerTariff.upsert({
          where: {
            pricing_uniqueNo: { pricing, uniqueNo: data.uniqueNo },
          },
          create: { pricing, ...data },
          update: { ...data, deletedAt: null },
        });
      }
      return rows.length;
    },
    { timeout: 60_000 },
  );
}

const include = {
  customer: { select: { name: true } },
  deliveryService: { select: { name: true } },
  truckingType: { select: { name: true } },
  transportMode: { select: { name: true } },
  originBranch: { select: { name: true } },
  destinationBranch: { select: { name: true } },
} as const;

export async function listCustomerTariffs(
  actor: AccessActor,
  pricing: TariffPricing,
  customerId?: number,
  take = 500,
) {
  assertPermission(actor, "view", "customer");
  const where = {
    pricing,
    ...live,
    customer: { ...live, ...readable(actor) },
    ...(customerId ? { customerId } : {}),
  };
  const [rows, last] = await Promise.all([
    prisma.customerTariff.findMany({
      where,
      include,
      orderBy: { uniqueNo: "asc" },
      take,
    }),
    // Numbering is shared by everyone, so the last Unique ignores scope.
    prisma.customerTariff.aggregate({
      where: { pricing },
      _max: { uniqueNo: true },
    }),
  ]);
  return { rows, lastUniqueNo: last._max.uniqueNo ?? 0 };
}

type Row = Awaited<ReturnType<typeof listCustomerTariffs>>["rows"][number];
export const serviceName = (r: Row) =>
  r.deliveryService?.name ?? r.truckingType?.name ?? "";
const fileRow = (r: Row) => [
  r.uniqueNo,
  r.customerId,
  serviceName(r),
  r.deliveryServiceId ?? r.truckingTypeId,
  r.transportMode.name,
  r.transportModeId,
  r.originBranch.name,
  r.originBranchId,
  r.destinationBranch.name,
  r.destinationBranchId,
  ...(r.pricing === "KG"
    ? [Number(r.minWeight), Number(r.price), Number(r.nextPrice)]
    : [Number(r.price)]),
  r.leadTimeDays ?? "",
];

/** Template (header only) or Export Tarif (same layout, so it re-imports). */
export async function tariffWorkbook(
  actor: AccessActor,
  pricing: TariffPricing,
  withData: boolean,
  customerId?: number,
) {
  assertPermission(actor, withData ? "view" : "update", "customer");
  const rows = withData
    ? (await listCustomerTariffs(actor, pricing, customerId, 20_000)).rows
    : [];
  const pick = { id: true, name: true } as const;
  const order = { name: "asc" as const };
  const [customers, services, modes, branches] = await Promise.all([
    prisma.customer.findMany({
      where: { ...live, ...readable(actor) },
      select: pick,
      orderBy: order,
    }),
    pricing === "TRUCKING"
      ? prisma.truckingType.findMany({
          where: live,
          select: pick,
          orderBy: order,
        })
      : prisma.deliveryService.findMany({
          where: live,
          select: pick,
          orderBy: order,
        }),
    prisma.transportMode.findMany({
      where: live,
      select: pick,
      orderBy: order,
    }),
    prisma.branch.findMany({ where: live, select: pick, orderBy: order }),
  ]);
  const book = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    ["Template Import Tarif Customers"],
    tariffColumns(pricing),
    ...rows.map(fileRow),
  ]);
  sheet["!cols"] = tariffColumns(pricing).map(() => ({ wch: 18 }));
  XLSX.utils.book_append_sheet(book, sheet, "Tarif");
  const serviceTitle = pricing === "TRUCKING" ? "Jenis Trucking" : "Service";
  const priceColumns =
    pricing === "KG"
      ? [
          {
            name: "MinKg",
            need: "Wajib",
            format: "Angka, maks 2 desimal",
            note: "Berat minimum (kg).",
          },
          {
            name: "Tarif Pertama",
            need: "Wajib",
            format: "Angka, maks 2 desimal",
            note: "Tarif untuk berat minimum. Tanpa titik ribuan.",
          },
          {
            name: "Tarif Selanjutnya",
            need: "Wajib",
            format: "Angka, maks 2 desimal",
            note: "Tarif per kg berikutnya.",
          },
        ]
      : [
          {
            name: pricing === "KOLI" ? "Tarif Koli" : "Tarif Trucking",
            need: "Wajib",
            format: "Angka, maks 2 desimal",
            note: "Tanpa titik ribuan.",
          },
        ];
  appendGuideSheets(
    book,
    {
      title: `Petunjuk Import Tarif Customer (${tariffLabel[pricing]})`,
      purpose:
        "Menambah tarif customer baru atau memperbarui tarif yang sudah ada dari satu file Excel. Satu baris satu tarif.",
      steps: [
        "Isi sheet Tarif mulai di bawah judul kolom. Jangan mengubah judul kolom.",
        "Unique adalah nomor tarif. Memakai nomor yang sudah ada berarti memperbarui tarif itu.",
        'Pilih nama di kolom Service, Moda By, Asal Code (Branch Office), dan Tujuan dari dropdown; kolom ID/Code di sebelahnya terisi otomatis. ID Customer: pilih "kode - nama" atau ketik kodenya. Daftar lengkap ada di sheet Keterangan.',
        "Simpan sebagai .xlsx lalu unggah di halaman Import Tarif.",
      ],
      columns: [
        {
          name: "Unique",
          need: "Wajib",
          format: "Angka bulat, unik",
          note: "Nomor tarif.",
        },
        {
          name: "ID Customer",
          need: "Wajib",
          format: "Angka",
          note: "Daftar Customer.",
        },
        {
          name: "Service ID",
          need: "Wajib",
          format: "Angka",
          note: `Kode dari daftar ${serviceTitle}.`,
        },
        {
          name: "Moda ID",
          need: "Wajib",
          format: "Angka",
          note: "Daftar Moda.",
        },
        {
          name: "Asal (Branch Office)",
          need: "Wajib",
          format: "Angka",
          note: "Kode cabang asal (kolom ke-8), terisi otomatis dari nama cabang yang dipilih di kolom Asal Code di sebelah kirinya.",
        },
        {
          name: "Tujuan Code",
          need: "Wajib",
          format: "Angka",
          note: "Kode cabang tujuan (daftar Cabang).",
        },
        ...priceColumns,
        {
          name: "Lead Time",
          need: "Opsional",
          format: "Angka bulat",
          note: "Estimasi hari.",
        },
      ],
      data: [
        master("customer", "ID Customer: customer pemilik tarif."),
        pricing === "TRUCKING"
          ? master("trucking", "Service ID untuk tarif Trucking: jenis truk.")
          : master("service", "Service ID: layanan yang diberi tarif."),
        master("moda", "Moda ID: moda yang diberi tarif."),
        master("cabang", "Asal (Branch Office) dan Tujuan: rute tarif."),
      ],
      related: [
        "Tarif tersimpan per customer, layanan, moda dan rute; isinya bisa diunduh lagi lewat Export Tarif.",
        "Tarif ini belum otomatis dipakai menghitung biaya AWB. Harga/Kg di Entry AWB masih diambil dari tarif Cek Ongkir (Kelola Tarif).",
      ],
      rules: [
        `Maksimal ${MAX_ROWS} baris per file.`,
        "Satu baris salah membatalkan seluruh file. Pesan kesalahan menyebut nomor baris.",
      ],
    },
    [
      { title: "Customer", usedBy: "ID Customer", items: customers },
      { title: serviceTitle, usedBy: "Service ID", items: services },
      { title: "Moda", usedBy: "Moda ID", items: modes },
      {
        title: "Cabang",
        usedBy: "Asal (Branch Office), Tujuan Code",
        items: branches,
      },
    ],
  );
  // Title row, header row, then data from row 3 (an export may be longer).
  const span: [number, number] = [3, 2 + Math.max(MAX_ROWS, rows.length)];
  // Name columns get the dropdown; the ID/Code column next to each is filled.
  // "Asal Code (Branch Office)" holds the origin name, "Asal (Branch
  // Office)" the code the import reads (provider layout).
  return writeWithDropdowns(book, "Tarif", [
    byCode(1, span, "Customer", customers),
    byName(2, 3, span, serviceTitle, services),
    byName(4, 5, span, "Moda", modes),
    byName(6, 7, span, "Cabang", branches),
    byName(8, 9, span, "Cabang", branches),
  ]);
}
