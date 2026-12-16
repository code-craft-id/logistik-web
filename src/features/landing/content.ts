import { z } from "zod";

/** Icons a service may use on the landing page. */
export const landingIcons = ["package", "truck", "container", "globe"] as const;
export type LandingIcon = (typeof landingIcons)[number];
export const landingIconLabels: Record<LandingIcon, string> = {
  package: "Paket",
  truck: "Truk",
  container: "Kontainer",
  globe: "Bola dunia",
};

export type LandingSettings = {
  heroTitle: string;
  heroSubtitle: string;
  servicesTitle: string;
  stepsTitle: string;
  stepsDescription: string;
  contactTitle: string;
  contactDescription: string;
  tagline: string;
  companyName: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  rateUrl: string;
  productUrl: string;
  trackingUrl: string;
  footerNote: string;
};
export type LandingServiceItem = {
  id: number;
  name: string;
  slug: string;
  summary: string;
  details: string[];
  icon: LandingIcon;
};
export type LandingStepItem = {
  id: number;
  title: string;
  description: string;
};
export type LandingContent = {
  settings: LandingSettings;
  services: LandingServiceItem[];
  steps: LandingStepItem[];
};

/**
 * Shown only when the database cannot be read. Matches the rows that the
 * landing_content migration inserts.
 */
export const fallbackLandingContent: LandingContent = {
  settings: {
    heroTitle: "Satu mitra untuk setiap kebutuhan pengiriman.",
    heroSubtitle:
      "Delivery Express, Trucking, Cargo, sampai Export & Import untuk kebutuhan usaha Anda.",
    servicesTitle: "Pilih layanan sesuai kiriman Anda.",
    stepsTitle: "Logistik yang mengikuti cara bisnis bergerak.",
    stepsDescription:
      "RED Logistik melayani pengiriman express, cargo, trucking, dan sewa kendaraan untuk kebutuhan usaha dan bisnis.",
    contactTitle: "Ceritakan kebutuhan pengiriman Anda.",
    contactDescription:
      "Tim RED Logistik siap membantu memilih layanan, armada, dan jadwal yang sesuai.",
    tagline: "Jasa pengiriman barang tepat waktu.",
    companyName: "RED Logistik · Roda Esa Dinamika",
    address:
      "Ruko Pesona Metropolitan Blok A No. 6, Rawalumbu, Kota Bekasi, Jawa Barat.",
    phone: "0813-1600-668",
    whatsappNumber: "628131600668",
    email: "support@red-ms.id",
    rateUrl: "https://www.redlogistik.co.id/cek-tarif",
    productUrl: "https://www.redlogistik.co.id/product",
    trackingUrl: "https://www.redlogistik.co.id/tracking",
    footerNote:
      "Detail layanan dan tarif dapat berubah. Konfirmasi ke tim RED Logistik.",
  },
  services: [
    {
      id: 1,
      name: "Delivery Express",
      slug: "delivery-express",
      summary:
        "Untuk kiriman yang mengutamakan kecepatan dengan biaya tetap efisien.",
      details: [
        "Reguler, estimasi 2–7 hari lewat darat, laut, atau udara.",
        "Satu Hari Sampai untuk kota besar lewat prioritas udara.",
        "Sameday dalam kota, proses hingga 24 jam.",
      ],
      icon: "package",
    },
    {
      id: 2,
      name: "Trucking",
      slug: "trucking",
      summary: "Door-to-door dan sewa armada, dalam kota maupun luar kota.",
      details: [
        "Carter truk: Blindvan, CDE, CDD, FUSO, dan wingbox.",
        "Cocok untuk distribusi yang butuh kendaraan khusus.",
      ],
      icon: "truck",
    },
    {
      id: 3,
      name: "Cargo",
      slug: "cargo",
      summary: "Untuk barang dalam jumlah besar lewat jalur darat.",
      details: [
        "Pilihan kereta api dan truk sesuai kebutuhan.",
        "Lebih ekonomis dan fleksibel untuk volume besar.",
      ],
      icon: "container",
    },
    {
      id: 4,
      name: "Export & Import",
      slug: "export-import",
      summary: "Pengiriman lintas negara untuk kebutuhan perdagangan.",
      details: [
        "Impor dari luar negeri ke Indonesia.",
        "Ekspor dari Indonesia ke luar negeri.",
      ],
      icon: "globe",
    },
  ],
  steps: [
    {
      id: 1,
      title: "Pilih layanan",
      description:
        "Tentukan layanan yang paling sesuai dengan jenis, ukuran, dan tujuan kiriman.",
    },
    {
      id: 2,
      title: "Hubungi tim RED",
      description:
        "Konsultasikan jadwal, armada, dan tarif lewat WhatsApp atau email.",
    },
    {
      id: 3,
      title: "Lacak kiriman",
      description:
        "Pantau status perjalanan barang dengan nomor AWB dari resi Anda.",
    },
  ],
};

export function isLandingIcon(value: string): value is LandingIcon {
  return (landingIcons as readonly string[]).includes(value);
}

/** Turns "0813-1600-668" into "+628131600668" for tel: links. */
export function phoneHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `tel:+${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`;
}

const text = (max: number) => z.string().trim().min(1, "Wajib diisi.").max(max);
const httpsUrl = z
  .url({ protocol: /^https$/, error: "Harus alamat https://." })
  .max(300);

export const settingsSchema = z.object({
  heroTitle: text(160),
  heroSubtitle: text(400),
  servicesTitle: text(160),
  stepsTitle: text(160),
  stepsDescription: text(600),
  contactTitle: text(160),
  contactDescription: text(400),
  tagline: text(160),
  companyName: text(160),
  address: text(300),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9 -]{5,28}$/, "Nomor telepon tidak valid."),
  whatsappNumber: z
    .string()
    .trim()
    .regex(
      /^62[0-9]{7,15}$/,
      "Tulis dengan kode negara, contoh 6281234567890.",
    ),
  email: z.email("Email tidak valid.").max(160),
  rateUrl: httpsUrl,
  productUrl: httpsUrl,
  trackingUrl: httpsUrl,
  footerNote: text(300),
});

const order = z.coerce.number().int().min(0).max(9999);
/** An unticked checkbox sends nothing, so a missing value means hidden. */
const active = z
  .enum(["on", "true", ""])
  .optional()
  .transform((value) => value === "on" || value === "true");

export const serviceSchema = z.object({
  name: text(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Pakai huruf kecil, angka dan tanda hubung, contoh delivery-express.",
    )
    .max(80),
  summary: text(300),
  /** One bullet point per line in the form. */
  details: z
    .string()
    .default("")
    .transform((value) =>
      value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().max(200, "Satu baris paling banyak 200 huruf."))
        .max(8, "Paling banyak 8 baris rincian."),
    ),
  icon: z.enum(landingIcons, "Pilih ikon."),
  sortOrder: order,
  isActive: active,
});

export const stepSchema = z.object({
  title: text(80),
  description: text(300),
  sortOrder: order,
  isActive: active,
});

export type ParsedService = z.infer<typeof serviceSchema>;
export type ParsedStep = z.infer<typeof stepSchema>;

/** First message per field, for showing under each input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    result[key] ??= issue.message;
  }
  return result;
}
