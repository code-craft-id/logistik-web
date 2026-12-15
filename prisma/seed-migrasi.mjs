import "dotenv/config";
import { localDatabaseUrl } from "./local-database.mjs";

/**
 * Data migrasi: master data awal yang sama dengan isian di web Vercel,
 * mengikuti struktur web asli (OBSERVED, bukan CONFIRMED). Idempotent: baris
 * dicari lewat kunci alami lalu dipakai ulang, tidak pernah diduplikasi.
 * Jalankan: node prisma/seed-migrasi.mjs
 * Data perusahaan dan alamat cabang adalah isian karangan, bukan data provider.
 */
const company = {
  name: "SOFTLOGISTIK",
  address: "Jl. Raya Industri No. 88, Kawasan Pergudangan Pulogadung",
  city: "Jakarta Timur",
  postalCode: "13260",
  phoneNumber: "021-4800123",
  faxNumber: "021-4800124",
  directorName: "Budi Santoso",
  taxId: "01.234.567.8-001.000",
  website: "www.softlogistik.co.id",
  email: "info@softlogistik.co.id",
  isDepositAgent: false,
  showPriceOnPrint: true,
};
const office = { code: "KANTOR-PUSAT", name: "KANTOR PUSAT" };
const branches = [
  { code: "JAK", name: "JAKARTA" },
  { code: "BAN", name: "BANDUNG" },
  {
    code: "SBY",
    name: "SURABAYA",
    address: "Jl. Rungkut Industri No. 15",
    city: "Surabaya",
    postalCode: "60293",
    phoneNumber: "031-8700123",
  },
];
const transportModes = ["DARAT", "UDARA"].map((name) => ({
  name,
  divider: "",
}));
const serviceCategories = [
  "LTL",
  "FTL",
  "International Courier",
  "Domestics FCL",
  "Domestics LCL",
  "Domestics Air freight",
  "International Air Freight",
];
const vehicleTypes = ["MINIBUS", "SEPEDA MOTOR", "TRUCK", "PICKUP"];
// [nama, kategori, moda]
const deliveryServices = [
  ["Reguler", "LTL", "UDARA"],
  ["Trucking", "FTL", "DARAT"],
  ["Express", "Domestics Air freight", "UDARA"],
  ["Kirim Motor", "Domestics FCL", "DARAT"],
  ["IPCN Reguler", "Domestics Air freight", "DARAT"],
  ["Cargo", "Domestics FCL", "DARAT"],
];

let prisma;
try {
  const connectionString = localDatabaseUrl(process.env.DATABASE_URL, {
    purpose: "seed",
    nodeEnv: process.env.NODE_ENV,
  });
  const [{ PrismaClient }, { PrismaPg }] = await Promise.all([
    import("../src/lib/db/generated/client.ts"),
    import("@prisma/adapter-pg"),
  ]);
  prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 3000 }),
  });

  const find = async (delegate, where, data) =>
    (await delegate.findFirst({ where: { ...where, deletedAt: null } })) ??
    (await delegate.create({ data: { ...where, ...data } }));

  await prisma.$transaction(
    async (tx) => {
      const co = await find(tx.company, { name: company.name }, company);
      const of = await find(
        tx.office,
        { code: office.code },
        {
          ...office,
          companyId: co.id,
          status: "ACTIVE",
        },
      );
      for (const { code, ...rest } of branches) {
        await find(
          tx.branch,
          { code },
          { ...rest, officeId: of.id, status: "ACTIVE" },
        );
      }
      const modes = {};
      for (const m of transportModes)
        modes[m.name] = await find(tx.transportMode, { name: m.name }, m);
      const cats = {};
      for (const name of serviceCategories)
        cats[name] = await find(tx.serviceCategory, { name }, {});
      for (const name of vehicleTypes) await find(tx.vehicleType, { name }, {});
      for (const [name, cat, mode] of deliveryServices)
        await find(
          tx.deliveryService,
          { name, serviceCategoryId: cats[cat].id },
          {
            transportModeId: modes[mode].id,
          },
        );
    },
    { timeout: 60000 },
  );
  console.log(
    "Seed migrasi selesai: perusahaan, kantor, cabang, moda, kategori, layanan, jenis kendaraan.",
  );
} catch (error) {
  console.error("Seed migrasi ditolak atau gagal. Tidak ada tulisan parsial.");
  if (process.env.DEBUG_SEED) console.error(error);
  process.exitCode = 1;
} finally {
  await prisma?.$disconnect();
}
