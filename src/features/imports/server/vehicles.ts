import "server-only";

import type { AccessActor } from "@/features/identity/permissions";
import { assertPermission } from "@/features/identity/server/access";
import { writableBranch } from "@/features/sales/server/parties";
import { prisma } from "@/lib/db";
import { master } from "@/lib/excel/guide-data";
import {
  filled,
  idSet,
  invalid,
  readRows,
  workbook,
} from "@/lib/excel/import-sheet";

/**
 * Provider Template Import Vehicle (owner supplied 2026-11-27). "Kode" is the
 * key: an existing code is updated. Jenis ID is an LMS trucking type; Type and
 * Merk are kept as text (LMS has no master for them).
 */
export const VEHICLE_COLUMNS = [
  "Kode",
  "Jenis",
  "Jenis ID",
  "Type",
  "Type ID",
  "Merk",
  "Merk ID",
  "Tahun",
  "No. Polisi",
  "Nama STNK",
  "No. STNK",
  "STNK Date",
  "Isi Silinder",
  "Warna",
  "Keterangan",
  "No. Rangka",
  "No. Mesin",
  "Warna TNKB",
  "Panjang",
  "Lebar",
  "Tinggi",
  "Branch",
  "Branch ID",
];
const live = { deletedAt: null };

export function parseVehicleFile(bytes: Uint8Array) {
  const seen = new Set<string>();
  // The provider file pre-fills a date in unused rows: key columns only.
  return readRows(bytes, VEHICLE_COLUMNS, [0, 8]).map((r) => {
    const code = r.required(r.text(0, 50), 0);
    if (seen.has(code)) r.bad(`Kode ${code} ganda di file.`);
    seen.add(code);
    const year = r.required(r.whole(7), 7);
    if (year < 1900 || year > 2100) r.bad("Tahun tidak valid.");
    const date = r.raw[11];
    let registrationDate: Date | undefined;
    if (date) {
      registrationDate =
        date instanceof Date
          ? new Date(
              Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
            )
          : new Date(`${r.text(11)}T00:00:00Z`);
      if (Number.isNaN(registrationDate.getTime()))
        r.bad("STNK Date pakai YYYY-MM-DD.");
    }
    return {
      line: r.line,
      code,
      year,
      licensePlate: r.required(r.text(8, 20), 8),
      values: filled({
        truckingTypeId: r.whole(2),
        bodyType: r.text(3, 100),
        brand: r.text(5, 100),
        registrationHolderName: r.text(9, 100),
        registrationNumber: r.text(10, 50),
        registrationDate,
        cylinderCapacity: r.text(12, 50),
        color: r.text(13, 50),
        description: r.text(14),
        chassisNumber: r.text(15, 100),
        engineNumber: r.text(16, 100),
        plateColor: r.text(17, 50),
        length: r.decimal(18),
        width: r.decimal(19),
        height: r.decimal(20),
        branchId: r.whole(22),
      }),
    };
  });
}

export async function importVehicles(actor: AccessActor, bytes: Uint8Array) {
  assertPermission(actor, "create", "vehicle");
  const rows = parseVehicleFile(bytes);
  return prisma.$transaction(
    async (tx) => {
      const select = { id: true } as const;
      const [existing, types, branches] = await Promise.all([
        tx.vehicle.findMany({
          where: {
            OR: [
              { code: { in: rows.map((r) => r.code) } },
              { licensePlate: { in: rows.map((r) => r.licensePlate) } },
            ],
          },
          select: {
            id: true,
            code: true,
            licensePlate: true,
            branchId: true,
            deletedAt: true,
          },
        }),
        tx.truckingType.findMany({ where: live, select }),
        tx.branch.findMany({ where: live, select }),
      ]);
      const [type, branch] = [types, branches].map(idSet);
      let created = 0;
      for (const { line, code, year, licensePlate, values } of rows) {
        const bad = (message: string) => invalid(`Baris ${line}: ${message}`);
        if (values.truckingTypeId && !type.has(values.truckingTypeId))
          bad("Jenis ID tidak ditemukan.");
        if (values.branchId && !branch.has(values.branchId))
          bad("Branch ID tidak ditemukan.");
        const old = existing.find((v) => v.code === code);
        if (existing.some((v) => v.licensePlate === licensePlate && v !== old))
          bad(`No. Polisi ${licensePlate} sudah dipakai.`);
        const data = {
          ...values,
          year,
          licensePlate,
          name: `${values.brand ?? "Kendaraan"} ${licensePlate}`.slice(0, 100),
        };
        if (old) {
          assertPermission(actor, "update", "vehicle");
          if (old.deletedAt) bad(`Kode ${code} milik data yang sudah dihapus.`);
          writableBranch(actor, old.branchId);
          if (values.branchId) writableBranch(actor, values.branchId);
          await tx.vehicle.update({ where: { id: old.id }, data });
        } else {
          writableBranch(actor, values.branchId);
          await tx.vehicle.create({
            data: {
              registrationHolderName: "",
              registrationNumber: "",
              cylinderCapacity: "",
              color: "",
              insuranceName: "",
              description: "",
              chassisNumber: "",
              engineNumber: "",
              ...data,
              code,
            },
          });
          created++;
        }
      }
      return `${created} kendaraan dibuat, ${rows.length - created} diperbarui.`;
    },
    { timeout: 60_000 },
  );
}

export async function vehicleTemplate(actor: AccessActor) {
  assertPermission(actor, "create", "vehicle");
  const pick = { id: true, name: true } as const;
  const order = { name: "asc" as const };
  const [types, branches] = await Promise.all([
    prisma.truckingType.findMany({ where: live, select: pick, orderBy: order }),
    prisma.branch.findMany({ where: live, select: pick, orderBy: order }),
  ]);
  return workbook(
    [["Template Import Vehicle"], [], VEHICLE_COLUMNS],
    [
      ["Jenis Kendaraan", types],
      ["Cabang", branches],
    ],
    {
      title: "Petunjuk Import Kendaraan",
      purpose:
        "Menambah atau memperbarui data kendaraan dari satu file Excel. Satu baris satu kendaraan.",
      steps: [
        "Isi sheet Data mulai di bawah judul kolom. Jangan mengubah judul kolom.",
        "Pilih nama di kolom Jenis dan Branch dari dropdown; Jenis ID dan Branch ID terisi otomatis. Daftar lengkap ada di sheet Keterangan.",
        "Simpan sebagai .xlsx lalu unggah di halaman Import Kendaraan.",
      ],
      columns: [
        {
          name: "Kode",
          need: "Wajib",
          format: "Teks, maks 50, unik",
          note: "Kode kendaraan. Tidak boleh ganda di file.",
        },
        {
          name: "Jenis / Jenis ID",
          need: "Opsional",
          format: "Angka",
          note: "Kode jenis kendaraan (daftar Jenis Kendaraan).",
        },
        {
          name: "Type, Merk",
          need: "Opsional",
          format: "Teks",
          note: "Type body dan merk. Kolom ID di sebelahnya tidak dipakai.",
        },
        {
          name: "Tahun",
          need: "Wajib",
          format: "Angka 1900-2100",
          note: "Tahun pembuatan.",
        },
        {
          name: "No. Polisi",
          need: "Wajib",
          format: "Teks, maks 20",
          note: "Plat nomor. Tidak boleh sama dengan kendaraan lain.",
        },
        {
          name: "Nama STNK, No. STNK",
          need: "Opsional",
          format: "Teks",
          note: "Data STNK.",
        },
        {
          name: "STNK Date",
          need: "Opsional",
          format: "YYYY-MM-DD",
          note: "Tanggal STNK.",
        },
        {
          name: "Isi Silinder, Warna, Keterangan",
          need: "Opsional",
          format: "Teks",
          note: "",
        },
        {
          name: "No. Rangka, No. Mesin, Warna TNKB",
          need: "Opsional",
          format: "Teks",
          note: "",
        },
        {
          name: "Panjang, Lebar, Tinggi",
          need: "Opsional",
          format: "Angka, maks 2 desimal",
          note: "Dimensi bak.",
        },
        {
          name: "Branch / Branch ID",
          need: "Opsional",
          format: "Angka",
          note: "Kode cabang pemilik (daftar Cabang).",
        },
      ],
      data: [
        master("trucking", "Jenis ID: jenis truk kendaraan."),
        master("cabang", "Branch ID: cabang pemilik kendaraan."),
      ],
      related: [
        "Kendaraan dipilih saat membuat Manifest dan tampil di Cek Transit, Cek Inbound dan Rekap Manifest.",
        "Gross Profit dan Rekap Gross Profit merangkum pendapatan dan biaya per kendaraan.",
      ],
      rules: [
        "Satu baris salah membatalkan seluruh file. Pesan kesalahan menyebut nomor baris.",
        "Kendaraan yang sudah dihapus tidak bisa dipakai ulang kodenya.",
      ],
      listColumns: { "Jenis Kendaraan": "Jenis ID", Cabang: "Branch ID" },
    },
    // Title row, blank row, header row, then data from row 4.
    [
      { list: "Jenis Kendaraan", column: 2, firstRow: 4, nameColumn: 1 },
      { list: "Cabang", column: 22, firstRow: 4, nameColumn: 21 },
    ],
  );
}
