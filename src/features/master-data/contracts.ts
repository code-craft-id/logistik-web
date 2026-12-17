import { z } from "zod";
import { identityId } from "@/features/identity/validation";

const status = z.enum(["ACTIVE", "INACTIVE"]);
/** 0 to 100 with at most two decimals; a comma is read as the decimal mark. */
const percent = z
  .union([z.number(), z.string().trim().min(1)])
  .transform((value) => String(value).replace(",", "."))
  .pipe(
    z
      .string()
      .regex(/^\d{1,3}(\.\d{1,2})?$/, "Persen harus angka 0 sampai 100.")
      .refine((value) => Number(value) <= 100, "Persen maksimal 100."),
  );
const dateInput = z
  .union([z.iso.date(), z.null()])
  .transform((value) =>
    value === null ? null : new Date(`${value}T00:00:00.000Z`),
  );
export const masterKinds = [
  "service_category",
  "goods_type",
  "cost_type",
  "term",
  "vehicle_type",
  "trucking_type",
  "delivery_service",
  "shipment_status",
  "vendor",
  "vendor_service",
  "driver",
  "courier",
  "marketing_person",
  "vehicle",
  "province",
  "regency",
  "district",
  "village",
  "postal_code",
  "transport_mode",
] as const;
export const masterKind = z.enum(masterKinds);
export type MasterKind = z.infer<typeof masterKind>;
export const serviceCategoryInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  status,
});
export const goodsTypeInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  status,
});
export const costTypeInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  status,
});
export const termInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(100),
  status,
});
export const vehicleTypeInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  status,
});
export const truckingTypeInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  status,
});
/** Provider dropdowns with fixed values; empty means not chosen (NULL). */
export const villageAreaTypes = ["Kabupaten", "Kota"] as const;
export const serviceProgiValues = ["Regular", "Economy", "Next Day"] as const;
function fixedChoice<T extends readonly [string, ...string[]]>(values: T) {
  return z
    .union([z.literal(""), z.null(), z.enum(values)])
    .optional()
    .transform((value) => value || null);
}
export const deliveryServiceInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  serviceCategoryId: identityId.nullable(),
  transportModeId: identityId.nullable(),
  /** Web asli "Service Progi". */
  serviceProgi: fixedChoice(serviceProgiValues),
  status,
});
export const shipmentStatusInput = z.strictObject({
  code: z.string().trim().max(20),
  name: z.string().trim().min(1).max(100),
  status,
});
export const vendorInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  address1: z.string().trim().max(4000),
  address2: z.string().trim().max(4000),
  city: z.string().trim().max(4000),
  postalCode: z.string().trim().max(4000),
  phone: z.string().trim().max(4000),
  fax: z.string().trim().max(4000),
  email: z.union([z.email().max(254), z.literal("")]),
  contactName: z.string().trim().max(4000),
  branch: z.string().trim().max(4000),
  /** Provider Accounting tab; left out (e.g. by imports) keeps what is stored. */
  debitFinAccountId: identityId.nullable().optional(),
  payableFinAccountId: identityId.nullable().optional(),
  revenueFinAccountId: identityId.nullable().optional(),
  revenueSharePercent: percent.optional(),
  commissionPercent: percent.optional(),
  status,
});
export const vendorServiceInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  vendorId: identityId,
  status,
});
export const driverInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  address: z.string().trim().max(4000),
  nationalIdNumber: z.string().trim().max(20),
  driverLicenseNumber: z.string().trim().max(20),
  phone: z.string().trim().max(20),
  branchId: identityId.nullable(),
  status,
});
export const courierInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  address: z.string().trim().max(4000),
  // Provider Tambah Kurir: Address1 and Address2; an empty Address2 is none.
  address2: z
    .string()
    .trim()
    .max(4000)
    .optional()
    .nullable()
    .transform((v) => v || null),
  nationalIdNumber: z.string().trim().max(20),
  phone: z.string().trim().max(20),
  branchId: identityId.nullable(),
  status,
});
export const marketingPersonInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  address: z.string().trim().max(4000),
  nationalIdNumber: z.string().trim().max(20),
  phone: z.string().trim().max(20),
  branchId: identityId.nullable(),
  status,
});
export const vehicleInput = z.strictObject({
  /** The provider form has no Nama; the server falls back to No. Polisi. */
  name: z.string().trim().max(100).optional(),
  truckingTypeId: identityId.nullable(),
  year: z
    .union([z.number(), z.string().trim().min(1)])
    .transform((value) => Number(value))
    .pipe(z.number().int().min(0).max(9999)),
  licensePlate: z.string().trim().max(20),
  registrationHolderName: z.string().trim().max(100),
  registrationNumber: z.string().trim().max(50),
  registrationDate: dateInput,
  cylinderCapacity: z.string().trim().max(50),
  color: z.string().trim().max(50),
  insuranceName: z.string().trim().max(100),
  insuranceExpiry: dateInput,
  description: z.string().trim().max(4000),
  chassisNumber: z.string().trim().max(100),
  engineNumber: z.string().trim().max(100),
  serviceTrucking: z.boolean(),
  branchId: identityId.nullable(),
  status,
});
export const provinceInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  status,
});
export const regencyInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  /** Web asli "Initial Airport": airport code typed by hand; empty = none. */
  initialAirport: z
    .string()
    .trim()
    .max(10)
    .transform((value) => value.toUpperCase() || null),
  provinceId: identityId.nullable(),
  /** Web asli "Branch Group": the branch that serves this regency. */
  branchId: identityId.nullable(),
  status,
});
/** Kecamatan belongs to one Kabupaten (owner 2026-12-03). */
export const districtInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  regencyId: identityId.nullable(),
  status,
});
/** Kelurahan: Kecamatan and its one postal code (owner 2026-12-04). */
export const villageInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  districtId: identityId.nullable(),
  postalCodeId: identityId.nullable(),
  /** Web asli "Jenis": Kabupaten or Kota. */
  areaType: fixedChoice(villageAreaTypes),
  status,
});
export const postalCodeInput = z.strictObject({
  code: z.string().trim().min(1).max(10),
  status,
});
export const transportModeInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  divider: z.string().trim().max(100),
  status,
});
export type MasterField = {
  key: string;
  label: string;
  type: "text" | "email" | "date" | "integer" | "boolean" | "choice";
  required?: boolean;
  private?: boolean;
  /** false keeps the field out of the list table. */
  table?: boolean;
  maxLength?: number;
  choice?: string;
  /** Provider form tab the field sits on, shown as a heading. */
  section?: string;
  /** Value a new record starts with. */
  defaultValue?: string;
  /** Fixed provider dropdown values for a text field. */
  options?: readonly string[];
};
export const masterForms: Record<
  MasterKind,
  {
    label: string;
    scoped: boolean;
    fields: MasterField[];
    /** Table columns when they differ from the form (read-only chain). */
    columns?: { key: string; label: string }[];
  }
> = {
  service_category: {
    label: "Kategori Layanan",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Kategori Layanan",
        type: "text",
        required: true,
        maxLength: 100,
      },
    ],
  },
  goods_type: {
    label: "Jenis Barang",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Jenis Barang",
        type: "text",
        required: true,
        maxLength: 100,
      },
    ],
  },
  cost_type: {
    label: "Tipe Pembayaran",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Tipe Pembayaran",
        type: "text",
        required: true,
        maxLength: 100,
      },
    ],
  },
  term: {
    label: "Termin",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Termin",
        type: "text",
        required: true,
        maxLength: 100,
      },
      { key: "description", label: "Keterangan", type: "text", maxLength: 100 },
    ],
  },
  vehicle_type: {
    label: "Jenis Kendaraan",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Tipe Kendaraan",
        type: "text",
        required: true,
        maxLength: 100,
      },
    ],
  },
  trucking_type: {
    label: "Jenis Trucking",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Jenis",
        type: "text",
        required: true,
        maxLength: 100,
      },
    ],
  },
  delivery_service: {
    label: "Layanan Pengantaran",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Nama Layanan",
        type: "text",
        required: true,
        maxLength: 100,
      },
      {
        key: "serviceCategoryId",
        label: "Kategori Layanan",
        type: "choice",
        choice: "service_category",
      },
      {
        key: "transportModeId",
        label: "Moda",
        type: "choice",
        choice: "transport_mode",
      },
      {
        key: "serviceProgi",
        label: "Service Progi",
        type: "text",
        options: serviceProgiValues,
        table: false,
      },
    ],
  },
  shipment_status: {
    label: "Status Pengiriman",
    scoped: false,
    fields: [
      { key: "code", label: "Kode", type: "text", maxLength: 20 },
      {
        key: "name",
        label: "Status",
        type: "text",
        required: true,
        maxLength: 100,
      },
    ],
  },
  vendor: {
    label: "Vendor",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Nama",
        type: "text",
        required: true,
        maxLength: 100,
      },
      { key: "address1", label: "Alamat 1", type: "text", maxLength: 4000 },
      { key: "address2", label: "Alamat 2", type: "text", maxLength: 4000 },
      { key: "city", label: "Kota", type: "text", maxLength: 4000 },
      { key: "postalCode", label: "Kode Pos", type: "text", maxLength: 4000 },
      { key: "phone", label: "No. Telp", type: "text", maxLength: 4000 },
      { key: "fax", label: "Fax", type: "text", maxLength: 4000 },
      {
        key: "contactName",
        label: "Nama Kontak",
        type: "text",
        maxLength: 4000,
      },
      { key: "email", label: "Email", type: "email", maxLength: 254 },
      { key: "branch", label: "Cabang", type: "text", maxLength: 4000 },
      {
        key: "debitFinAccountId",
        label: "Debit Account",
        type: "choice",
        choice: "fin_account",
        section: "Accounting",
        table: false,
      },
      {
        key: "payableFinAccountId",
        label: "Credit Account (Hutang)",
        type: "choice",
        choice: "fin_account",
        section: "Accounting",
        table: false,
      },
      {
        key: "revenueFinAccountId",
        label: "Credit Account (Pendapatan)",
        type: "choice",
        choice: "fin_account",
        section: "Accounting",
        table: false,
      },
      {
        key: "revenueSharePercent",
        label: "Bagi Hasil (%)",
        type: "text",
        required: true,
        defaultValue: "100",
        maxLength: 6,
        section: "Accounting",
        table: false,
      },
      {
        key: "commissionPercent",
        label: "Komisi (%)",
        type: "text",
        required: true,
        defaultValue: "0",
        maxLength: 6,
        section: "Accounting",
        table: false,
      },
    ],
    // Provider vendor list: ID, Nama, Nama Kontak, Kontak, Cabang, Status.
    columns: [
      { key: "id", label: "ID" },
      { key: "name", label: "Nama" },
      { key: "contactName", label: "Nama Kontak" },
      { key: "phone", label: "Kontak" },
      { key: "branch", label: "Cabang" },
    ],
  },
  vendor_service: {
    label: "Layanan Vendor",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Nama",
        type: "text",
        required: true,
        maxLength: 100,
      },
      {
        key: "vendorId",
        label: "Vendor",
        type: "choice",
        choice: "vendor",
        required: true,
      },
    ],
  },
  driver: {
    label: "Driver",
    scoped: true,
    fields: [
      {
        key: "name",
        label: "Nama",
        type: "text",
        required: true,
        maxLength: 100,
      },
      { key: "address", label: "Alamat", type: "text", maxLength: 4000 },
      {
        key: "nationalIdNumber",
        label: "Nomor KTP",
        type: "text",
        private: true,
        maxLength: 20,
      },
      {
        key: "driverLicenseNumber",
        label: "Nomor SIM",
        type: "text",
        private: true,
        maxLength: 20,
      },
      { key: "phone", label: "Telepon", type: "text", maxLength: 20 },
      { key: "branchId", label: "Cabang", type: "choice", choice: "branch" },
    ],
  },
  courier: {
    label: "Kurir",
    scoped: true,
    fields: [
      {
        key: "name",
        label: "Nama",
        type: "text",
        required: true,
        maxLength: 100,
      },
      { key: "address", label: "Alamat", type: "text", maxLength: 4000 },
      {
        key: "address2",
        label: "Alamat 2",
        type: "text",
        maxLength: 4000,
        table: false,
      },
      {
        key: "nationalIdNumber",
        label: "KTP",
        type: "text",
        private: true,
        maxLength: 20,
      },
      { key: "phone", label: "No. Telp", type: "text", maxLength: 20 },
      { key: "branchId", label: "Cabang", type: "choice", choice: "branch" },
    ],
  },
  marketing_person: {
    label: "Marketing",
    scoped: true,
    fields: [
      {
        key: "name",
        label: "Nama",
        type: "text",
        required: true,
        maxLength: 100,
      },
      { key: "address", label: "Alamat", type: "text", maxLength: 4000 },
      {
        key: "nationalIdNumber",
        label: "Nomor KTP",
        type: "text",
        private: true,
        maxLength: 20,
      },
      { key: "phone", label: "Telepon", type: "text", maxLength: 20 },
      { key: "branchId", label: "Cabang", type: "choice", choice: "branch" },
    ],
  },
  vehicle: {
    label: "Kendaraan",
    scoped: true,
    // Tambah Kendaraan as on the provider (OBSERVED 2026-12-17): no Nama;
    // the server names the vehicle after its No. Polisi.
    fields: [
      {
        key: "truckingTypeId",
        label: "Jenis",
        type: "choice",
        choice: "trucking_type",
      },
      { key: "year", label: "Tahun", type: "integer", required: true },
      { key: "licensePlate", label: "No. Polisi", type: "text", maxLength: 20 },
      {
        key: "registrationHolderName",
        label: "Nama STNK",
        type: "text",
        maxLength: 100,
      },
      {
        key: "registrationNumber",
        label: "No. STNK",
        type: "text",
        maxLength: 50,
      },
      { key: "registrationDate", label: "STNK Date", type: "date" },
      {
        key: "cylinderCapacity",
        label: "Isi Silinder",
        type: "text",
        maxLength: 50,
      },
      { key: "color", label: "Warna", type: "text", maxLength: 50 },
      {
        key: "insuranceName",
        label: "Nama Asuransi",
        type: "text",
        maxLength: 100,
      },
      {
        key: "insuranceExpiry",
        label: "Tanggal Habis Asuransi",
        type: "date",
      },
      {
        key: "description",
        label: "Keterangan",
        type: "text",
        maxLength: 4000,
      },
      {
        key: "chassisNumber",
        label: "No. Rangka",
        type: "text",
        maxLength: 100,
      },
      { key: "engineNumber", label: "No. Mesin", type: "text", maxLength: 100 },
      { key: "serviceTrucking", label: "Service Trucking", type: "boolean" },
      { key: "branchId", label: "Cabang", type: "choice", choice: "branch" },
    ],
    columns: [
      { key: "truckingTypeId", label: "Jenis" },
      { key: "licensePlate", label: "Nopol" },
      { key: "branchId", label: "Cabang" },
    ],
  },
  province: {
    label: "Provinsi",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Provinsi",
        type: "text",
        required: true,
        maxLength: 100,
      },
    ],
  },
  regency: {
    label: "Kabupaten",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Kabupaten",
        type: "text",
        required: true,
        maxLength: 100,
      },
      {
        key: "initialAirport",
        label: "Initial Airport",
        type: "text",
        maxLength: 10,
      },
      {
        key: "provinceId",
        label: "Provinsi",
        type: "choice",
        choice: "province",
      },
      { key: "branchId", label: "Cabang", type: "choice", choice: "branch" },
    ],
  },
  district: {
    label: "Kecamatan",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Kecamatan",
        type: "text",
        required: true,
        maxLength: 100,
      },
      {
        key: "regencyId",
        label: "Kabupaten",
        type: "choice",
        choice: "regency",
      },
    ],
    columns: [
      { key: "province", label: "Provinsi" },
      { key: "regencyId", label: "Kabupaten" },
      { key: "name", label: "Kecamatan" },
    ],
  },
  village: {
    label: "Kelurahan",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Kelurahan",
        type: "text",
        required: true,
        maxLength: 100,
      },
      {
        key: "districtId",
        label: "Kecamatan",
        type: "choice",
        choice: "district",
      },
      {
        key: "postalCodeId",
        label: "Kode Pos",
        type: "choice",
        choice: "postal_code",
      },
      {
        key: "areaType",
        label: "Jenis",
        type: "text",
        options: villageAreaTypes,
      },
    ],
    columns: [
      { key: "name", label: "Kelurahan" },
      { key: "province", label: "Provinsi" },
      { key: "regency", label: "Kabupaten" },
      { key: "districtId", label: "Kecamatan" },
      { key: "areaType", label: "Jenis" },
      { key: "postalCodeId", label: "Kode Pos" },
    ],
  },
  postal_code: {
    label: "Kode Pos",
    scoped: false,
    fields: [{ key: "code", label: "Kode Pos", type: "text", maxLength: 10 }],
  },
  transport_mode: {
    label: "Moda",
    scoped: false,
    fields: [
      {
        key: "name",
        label: "Moda",
        type: "text",
        required: true,
        maxLength: 100,
      },
      { key: "divider", label: "Divider", type: "text", maxLength: 100 },
    ],
  },
};
