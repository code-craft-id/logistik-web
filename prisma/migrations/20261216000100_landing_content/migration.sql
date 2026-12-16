-- New tables only; existing rows are not touched.
-- Fills them with the text the landing page showed before this change,
-- so /landing looks the same right after migrating.
-- Rollback: DROP TABLE "landing_steps"; DROP TABLE "landing_services"; DROP TABLE "landing_settings";

CREATE TABLE "landing_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "hero_title" VARCHAR(160) NOT NULL,
    "hero_subtitle" VARCHAR(400) NOT NULL,
    "services_title" VARCHAR(160) NOT NULL,
    "steps_title" VARCHAR(160) NOT NULL,
    "steps_description" VARCHAR(600) NOT NULL,
    "contact_title" VARCHAR(160) NOT NULL,
    "contact_description" VARCHAR(400) NOT NULL,
    "tagline" VARCHAR(160) NOT NULL,
    "company_name" VARCHAR(160) NOT NULL,
    "address" VARCHAR(300) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "whatsapp_number" VARCHAR(20) NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "rate_url" VARCHAR(300) NOT NULL,
    "product_url" VARCHAR(300) NOT NULL,
    "tracking_url" VARCHAR(300) NOT NULL,
    "footer_note" VARCHAR(300) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "landing_settings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "landing_settings_single_row" CHECK ("id" = 1)
);

CREATE TABLE "landing_services" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "summary" VARCHAR(300) NOT NULL,
    "details" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "icon" VARCHAR(20) NOT NULL DEFAULT 'package',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "landing_services_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "landing_steps" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(80) NOT NULL,
    "description" VARCHAR(300) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "landing_steps_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "landing_services_deleted_at_is_active_sort_order_idx" ON "landing_services"("deleted_at", "is_active", "sort_order");
CREATE INDEX "landing_steps_deleted_at_is_active_sort_order_idx" ON "landing_steps"("deleted_at", "is_active", "sort_order");

-- A deleted service frees its anchor for reuse.
CREATE UNIQUE INDEX "landing_services_slug_live_key" ON "landing_services"("slug") WHERE "deleted_at" IS NULL;

INSERT INTO "landing_settings" (
    "id", "hero_title", "hero_subtitle", "services_title", "steps_title",
    "steps_description", "contact_title", "contact_description", "tagline",
    "company_name", "address", "phone", "whatsapp_number", "email",
    "rate_url", "product_url", "tracking_url", "footer_note", "updated_at"
) VALUES (
    1,
    'Satu mitra untuk setiap kebutuhan pengiriman.',
    'Delivery Express, Trucking, Cargo, sampai Export & Import untuk kebutuhan usaha Anda.',
    'Pilih layanan sesuai kiriman Anda.',
    'Logistik yang mengikuti cara bisnis bergerak.',
    'RED Logistik melayani pengiriman express, cargo, trucking, dan sewa kendaraan untuk kebutuhan usaha dan bisnis.',
    'Ceritakan kebutuhan pengiriman Anda.',
    'Tim RED Logistik siap membantu memilih layanan, armada, dan jadwal yang sesuai.',
    'Jasa pengiriman barang tepat waktu.',
    'RED Logistik · Roda Esa Dinamika',
    'Ruko Pesona Metropolitan Blok A No. 6, Rawalumbu, Kota Bekasi, Jawa Barat.',
    '0813-1600-668',
    '628131600668',
    'support@red-ms.id',
    'https://www.redlogistik.co.id/cek-tarif',
    'https://www.redlogistik.co.id/product',
    'https://www.redlogistik.co.id/tracking',
    'Detail layanan dan tarif dapat berubah. Konfirmasi ke tim RED Logistik.',
    CURRENT_TIMESTAMP
);

INSERT INTO "landing_services" ("name", "slug", "summary", "details", "icon", "sort_order", "updated_at") VALUES
    ('Delivery Express', 'delivery-express',
     'Untuk kiriman yang mengutamakan kecepatan dengan biaya tetap efisien.',
     ARRAY['Reguler, estimasi 2–7 hari lewat darat, laut, atau udara.',
           'Satu Hari Sampai untuk kota besar lewat prioritas udara.',
           'Sameday dalam kota, proses hingga 24 jam.'],
     'package', 1, CURRENT_TIMESTAMP),
    ('Trucking', 'trucking',
     'Door-to-door dan sewa armada, dalam kota maupun luar kota.',
     ARRAY['Carter truk: Blindvan, CDE, CDD, FUSO, dan wingbox.',
           'Cocok untuk distribusi yang butuh kendaraan khusus.'],
     'truck', 2, CURRENT_TIMESTAMP),
    ('Cargo', 'cargo',
     'Untuk barang dalam jumlah besar lewat jalur darat.',
     ARRAY['Pilihan kereta api dan truk sesuai kebutuhan.',
           'Lebih ekonomis dan fleksibel untuk volume besar.'],
     'container', 3, CURRENT_TIMESTAMP),
    ('Export & Import', 'export-import',
     'Pengiriman lintas negara untuk kebutuhan perdagangan.',
     ARRAY['Impor dari luar negeri ke Indonesia.',
           'Ekspor dari Indonesia ke luar negeri.'],
     'globe', 4, CURRENT_TIMESTAMP);

INSERT INTO "landing_steps" ("title", "description", "sort_order", "updated_at") VALUES
    ('Pilih layanan', 'Tentukan layanan yang paling sesuai dengan jenis, ukuran, dan tujuan kiriman.', 1, CURRENT_TIMESTAMP),
    ('Hubungi tim RED', 'Konsultasikan jadwal, armada, dan tarif lewat WhatsApp atau email.', 2, CURRENT_TIMESTAMP),
    ('Lacak kiriman', 'Pantau status perjalanan barang dengan nomor AWB dari resi Anda.', 3, CURRENT_TIMESTAMP);
