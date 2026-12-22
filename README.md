# Logistics Management System

Next.js 16 App Router, strict TypeScript, Prisma/PostgreSQL, Better Auth and
Tailwind v4. Read `AGENTS.md`, `docs/PRD.md`, then `docs/ROADMAP.md`.
Deployment is self-hosted; CI/staging remain shared FND-02 work.

## Local setup

1. Use Node.js **24.15.0** (`.nvmrc`), not the shell's older default:

   ```sh
   nvm use
   npm ci
   ```

2. Copy `.env.example` to `.env` only if you do not already have local settings.
   Set development/test database URLs, `BETTER_AUTH_URL`, and a random
   `BETTER_AUTH_SECRET` of at least 32 characters (for example,
   `openssl rand -hex 32`). Never commit local credentials or session cookies.
3. Start local PostgreSQL major **18**. Development uses `logistik_web`; integration
   tests require the separate `logistik_web_test`. Do not reset existing databases.
4. Validate and generate without applying migrations:

   ```sh
   npx --no-install prisma validate
   npx --no-install prisma generate
   npm run check
   npm run build
   ```

Generated Prisma files are ignored; regenerate after installation/schema changes.
Read-only migration checks:

```sh
npx --no-install prisma migrate status
npx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
```

Apply only reviewed migrations, through `node prisma/migrate-local.mjs` for
development or `node prisma/migrate-test.mjs` for tests. These commands **change
their target database**; they are not setup verification. No `db push`, reset or
rewriting applied SQL. Existing PLT-01 migrations and business rules still need
review; see `docs/decisions/PLT-01.md`.

## Production release

Settings for the server's environment (`.env.example` has the full list):

| Variable | Needed | Notes |
|---|---|---|
| `DATABASE_URL` | Yes | Production PostgreSQL. `DIRECT_URL` (optional) is used for migrations when the app goes through a pooler. |
| `BETTER_AUTH_SECRET` | Yes | Random, at least 32 characters (`openssl rand -hex 32`). Also signs upload tokens and encrypts the saved AI key, so do not change it after go-live. |
| `BETTER_AUTH_URL` | Yes | Public https address of the app, without a trailing slash. Without it sign-in falls back to `http://localhost:3000`. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | For uploads | User photo, POD photos and ticket Upload File/Picture. When empty, uploads are refused. Ticket uploads take images only. |
| `WHATSAPP_GATEWAY_URL`, `WHATSAPP_GATEWAY_API_KEY` | For WhatsApp | https address of the wa-gateway (no `/api`), and a key of at least 32 characters listed in the gateway's `API_KEYS`. `WHATSAPP_DAILY_LIMIT` is optional. |
| `HELP_AI_URL`, `HELP_AI_KEY`, `HELP_AI_MODEL` | Optional | Help chat AI. Empty means built-in help texts only. |
| `HELP_AI_ADMIN` | Optional | See below. |
| `FEATURE_AWB_SCAN` | Optional | `"true"` turns on Scan AWB. |

`HELP_AI_ADMIN` names the one hidden account that may manage `/pengaturan-ai`.
Create that user in Manajemen User first, then set the variable and restart:
once it is set, user management refuses to create a user with that username or
to rename a user to it (`USERNAME_RESERVED`). The account holds no group rights
anywhere (it is stripped in `loadAccessActor`, which every service uses), and it
never counts as the remaining administrator.

Release steps on the server:

```sh
git pull
npm ci
npx prisma migrate deploy
npm run build
# restart the app service
```

**Back up the database before this `migrate deploy`** if it already holds data.
`20261203000100_wilayah_indonesia` only links old regency rows whose name equals
the official name ("Gianyar" does not match "Kabupaten Gianyar"), so the official
row is added next to the old one. `20261222000200_merge_duplicate_regencies`
then merges the old row into the official one and moves its customers,
consignees and kecamatan. A name that fits both a Kabupaten and a Kota
("Bogor"), or no official name, is left alone. List what remains, and merge or
rename those by hand:

```sql
SELECT id, name FROM regencies WHERE code IS NULL AND deleted_at IS NULL ORDER BY name;
```

The Excel Kabupaten import still matches names exactly, so write the full
official name ("Kabupaten Gianyar") there to avoid a new duplicate.

## Tests and fake fixtures

- `npm run check`: lint, typecheck and database-free unit/UI tests.
- `npm run test:integration`: explicitly opt into PostgreSQL tests. They create,
  mutate and clean up their own fake identity fixtures and run schema/seed checks;
  this is **not read-only** and no longer only `SELECT 1`. Target guards require
  exact `logistik_web_test`, loopback, non-production and a target distinct from
  development. Never point this at shared or real data.
- `npm run test:load`: local load test on the development database after
  `scripts/load-test/seed.sql`; see `docs/LOAD_TEST.md`.
- `npm run db:seed`: guarded, development-only fake fixtures. Existing matching
  fixtures are preserved; collisions roll back. It does not provision credentials.
  `scripts/seed-direct.mjs` delegates to the same guarded seed.

CLI/integration configuration loads `.env`; process variables take precedence.
Local admin bootstrap scripts require an explicit local target/password and
separate privilege initialization. They are not production provisioning and
are never run automatically.

## Application routes and scope

Run `npm run dev`, then visit `http://localhost:3000`.

| Route | Current purpose |
| --- | --- |
| `/` | Public company-information placeholder; no fabricated company records |
| `/login` | Username/password login |
| `/dashboard` | Protected existing dashboard preview; no live KPIs |
| `/group-user`, `/user-management`, `/hak-akses-menu` | Partial PLT-01 identity management with server permission checks |
| `/profile` | Own profile/password and session management |
| `/ui-examples` | Protected, explicitly synthetic shared UI examples |

The old presentation inventory retains `/` as its source dashboard identifier;
runtime navigation maps that destination to `/dashboard`. Other office/master
data and Dev 2/3 domain screens remain previews. Do not treat menu availability or
schema storage as approved workflows.

PLT-01 is **PARTIAL, acceptance BLOCKED**: D-03/D-04 organization/permission
evidence and review remain missing. Remaining Dev 1 work and verification are in
`docs/decisions/PLT-01.md`. No deployment or production readiness is claimed.

Pages/layouts remain Server Components; interactive boundaries are isolated.
Primitives live in `src/components/ui/`, shared compositions in
`src/components/patterns/`, and shared tokens only in `src/app/globals.css`.
Follow `DESIGN.md`; read the installed Next.js guides in
`node_modules/next/dist/docs/` before implementation.

## Money rules added by the 2026-12-22 audit

These are defaults chosen for the release; finance should confirm them.

- **Debit Saldo (agent deposit)** on `/agent-deposit` takes two users. A user
  with `agent:update` asks with the amount, a transfer reference and a photo of
  the proof (needs the Cloudinary settings above). A different user with
  `journal:post` approves or rejects it. Approval picks a Kas/Bank account and a
  liability account for agent deposits (create both in Data Akun first), posts
  the journal and adds the balance. A reference can be used once unless its
  request was rejected. AWB charges against the deposit do not post journals yet.
- **Arus Kas** includes every posted Kas/Bank movement. Kasir vouchers may pick
  an arus kas category; without one they count as Operasional, including
  vouchers posted before this change. Moves between Kas/Bank accounts and
  opening balances are not counted.
- **Payment type TRF** (also `TRANSFER`) has its own column in Rekap Transaksi
  and counts in Total Penagihan, Rekap Harian and Report Customer.

## AWB to another branch

As in the provider app, Entry AWB, agent AWBs and the Excel AWB import let a
branch user pick any **active** branch as Tujuan (destination). Only Asal
(origin) must be one of the user's own branches; administrators may use any
branch. A deleted or inactive destination is refused (`VALIDATION_MASTER_NOT_FOUND`,
or "Kode cabang tidak aktif atau tidak ditemukan." on the import). The
destination branch then sees the AWB through its usual inbound scope (On Site
Inbound, Cek Inbound, DRS, Modul and reports). Rules live in `createTransaction`
in `src/features/bookings/server/service.ts` and in
`src/features/bookings/server/awb-import.ts`.

## Manifest status flow

On `/manifest/[id]`, staff with `manifest:update` move a manifest one step at a
time with the status buttons (rules in
`src/features/shipments/manifest-status.ts`, service
`src/features/shipments/server/manifest-status-service.ts`):

1. **Draft:** the manifest is created and AWBs are added.
2. **Loaded:** goods are on the vehicle; needs at least one AWB and locks the
   contents (no more AWBs can be added).
3. **In Transit:** the vehicle departs. Every active AWB on the manifest moves
   from Open or Returned to In Transit with its own status history
   (`MANIFEST_DEPARTED <manifest no.>`); Delivered or Cancelled AWBs are left
   as they are and listed in the result. Transit and inbound scans need the
   manifest to be past Draft.
4. **Arrived:** the destination branch marks arrival, then scans inbound.
5. **Delivered** (optional) and **Closed:** the manifest is finished.

Loaded and In Transit are done by the owner or origin branch; Arrived,
Delivered and Closed by the owner or destination branch. Each change is one
database transaction that locks the manifest, refuses skipped or stale steps,
and writes `manifest_status_history` (actor, time, prior and new status),
shown on the manifest page.

## Booking: received at warehouse, pickup origin, AWB return

As in the provider app, a booking (`/bookings`) now has the status
**RECEIVE AT WAREHOUSE** and two fields, **Asal Pickup** (where the goods are
collected) and **AWB Kembali?** (Y/N). Both are on the booking form and on the
printed booking slip.

A booking approver of the origin branch presses **Gudang** on a row in
WAITING TO PICKUP (the shipper dropped the goods off) or SUCCESS PICKUP (the
courier brought them in). The booking then shows RECEIVE AT WAREHOUSE with the
time and the user who received it. A received or cancelled booking cannot be
received again. Harian Kurir counts received bookings as picked up. Service:
`receiveAtWarehouse` in `src/features/bookings/server/pickup.ts`.

## Dimensi popup as in the provider app

Checked again against the provider's Tambah Booking popup on 2026-12-17.
There is one popup component, `DimensionDialog` in
`src/features/bookings/components/dimension-dialog.tsx`, used by Tambah
Booking and Entry AWB.

- **Trigger:** on Tambah Booking the button reads **Use Dimensi**; pressing it
  shows **Manual** and **Dimensi**, as on the provider. **Dimensi** opens the
  popup; **Manual** goes back to typing Volume and Berat by hand and drops the
  per-koli rows. Entry AWB shows **Dimensi** straight away.
- **Columns per koli:** Koli, Panjang, Lebar, Tinggi (cm), Volume (read only),
  Berat (Kg), Berat diambil (read only), Biaya Packing and Keterangan, with a
  **Copy** button on each row (copies the koli to the next one) and **Copy
  All** in the header (copies koli 1 to every koli).
- **Biaya Packing:** a tick box, an amount (0, read only) and a **Change**
  button. Change works only once the koli is ticked, and unlocks the amount.
- **Total row:** Volume, Berat, Berat diambil and the Biaya Packing total, then
  **Terberat (Kg)** and **Berikutnya**.
- **Berikutnya** fills Volume, Berat (Kg), Terberat (Kg) and, when at least one
  koli is ticked, Biaya Packing (sum of the ticked koli). With no koli ticked
  the Biaya Packing typed on the form stays.
- Server (`calculateDimensionTotals` in `src/features/bookings/server/service.ts`)
  recalculates the same totals; the row schema accepts `note` (Keterangan,
  up to 200 characters).
- **Stored per koli:** the rows (Panjang, Lebar, Tinggi, Berat, ticked Biaya
  Packing and Keterangan) are saved with the booking and the AWB in
  `dimension_rows` (JSONB array, helpers in
  `src/features/bookings/dimension-rows.ts`). They show as **Detail Dimensi**
  on the AWB detail page (`/transactions/[id]`) and on the printed booking
  slip. Migration `20261217000300_dimension_rows` adds the column to
  `bookings` and `transactions` (nullable, must be an array); older rows stay
  empty. Rollback: drop the two columns.

## Booking form and list as in the provider app

Checked against the provider's pages on 2026-12-16 (screenshots in the project
files under `screenshots/booking-form/`).

**Tambah Booking** (`/bookings/new`) has the provider's fields, order, labels
and dropdown texts. Left: AWB No. and Tanggal, Pricing Type (Harga/Kg,
Harga/Koli, Trucking), Pickup By (courier of the origin branch; choosing one
assigns the booking), Asal Pickup, Asal, Tujuan, Customer, Marketing, sender
Nama, Alamat, No. Telp and DO / Reff, Layanan and DOC / PAC, Via Moda and
Pembayaran, Isi Barang, Keterangan, then Koli, Use Dimensi, Volume, Berat (Kg)
and Terberat (Kg). Right: Penerima (earlier receivers, with a checkbox to type
a new one), receiver Nama, Alamat Penerima, No. Telp, AWB Kembali?, Harga Kg I,
Min KG and LT (Hari) from the route tariff, Harga/Kg and Asuransi (N/Y), Biaya
Lain, Biaya Packing, Biaya Pickup, Total Biaya, Discount(%), PPN(%) (checkbox,
11%), Grand Total with Ganti Harga, and Simpan.

- **Asal Pickup** is now a searchable list of kecamatan (`pickupDistrictId`),
  as on the provider page; the name is also kept in `pickupOrigin`, so older
  bookings and the slip keep working. The list shows "Kecamatan, Kabupaten"
  because many kecamatan share a name.
- **Price** is calculated on the server like Entry AWB (`priceAwb`): Harga/Kg x
  max(Terberat, Min KG), Harga/Koli x Koli, or one Trucking price, plus Biaya
  Lain, Packing and Pickup, minus Discount(%), plus PPN(%) on the discounted
  amount. Grand Total is stored in `biaya`.
- Marketing must belong to the user's branch (or no branch).

**Kelola Booking** (`/bookings`) shows the provider's 18 columns in the same
order: Action (Print), Pickup (courier, ✔ assign, Gudang), Disapprove (✖
cancel), Booking No., Tanggal, Asal, Tujuan, Pengirim, Penerima, Koli, Kilo,
Volume, Goods Value, Persentase(%), Fee COD, Tarif(Rp.), Dibuat Oleh and
Status. A booking has no goods value or COD (the provider form has neither), so
those three columns read 0 as on the provider. The search bar is the
provider's: Select Searching (Booking No. or Periode Date), Search, Refresh and
Tambah Booking. The checkbox in Action still selects bookings for "Print
terpilih (barcode)".

Migration `20261216000700_booking_form_pricing` adds `pickup_district_id`,
`pricing_type`, `marketing_person_id`, `lead_time`, `insured`, `other_fee`,
`packing_fee`, `pickup_fee`, `discount_percent` and `ppn_percent` to
`bookings` (all optional, `insured` defaults to false). Run
`npx prisma migrate deploy` on the server after pulling. Rollback is a forward
fix (drop the two foreign keys, the two indexes and the ten columns in a new
migration).

## Customer, Penerima, Manifest and DRS fields as in the provider app

Checked against the provider's pages on 2026-12-16 (read only).

**Customer** (`/marketing`, tab Customer). The form has the provider's three
tabs, shown as three groups. Data Customer: Nama, Alamat, Kabupaten, No. Telp,
Fax, Nama Kontak, Email, Marketing, Cabang, Term, POD (Not Required /
Required), Jenis Biaya, Status (ON/OFF) and WA Notif (ON/OFF). NPWP: NPWP,
Nama NPWP, Alamat 1 and 2, Kota and Kode Pos (stored in
`customer_tax_profiles`). Data Account: Akun (left blank it becomes `CUST` and
the id padded to 4 digits, e.g. CUST0005), Debit Account and Credit Account
(active accounts from Perkiraan, `fin_accounts`) and Max Debt (recorded only;
it does not block AWBs yet). The list shows the provider's columns: Cust. ID,
Nama, Akun, No. Telp, Nama Kontak, Marketing, Cabang and Status. A customer
with Status OFF is hidden from the Customer picker on Booking and Entry AWB;
older documents keep it.

**Penerima** (`/marketing`, tab Penerima). The form adds Alamat 2, Kabupaten,
Fax, Email and Status (ON/OFF); the columns already existed. Penerima OFF is
not offered in the Penerima picker. The list shows Nama, Alamat, Kabupaten, No.
Telp, PIC, Customer, Cabang and Status.

**Manifest** list adds Tot. Biaya (Rp.), the sum of the active AWBs' Grand
Total, shown as "Tidak tersedia" when an AWB has no price, and Keberangkatan,
the date the manifest first moved to In Transit.

**Tambah DRS** (Kurir Kota) has the provider's Status choice: Tujuan (deliver
to the receivers) or Agent (then Agen is required). Placeholders read Select
Courier / Driver / Vehicle as on the provider. The DRS list adds Status
(Tujuan/Agent) and Create DRS (who made it).

Migration `20261216000800_customer_form_provider_fields` adds `status`
(default ACTIVE), `account_code`, `max_debt`, `debit_fin_account_id` and
`credit_fin_account_id` to `customers`. Run `npx prisma migrate deploy` on the
server after pulling. Rollback is a forward fix (drop the two foreign keys, the
three indexes and the five columns in a new migration).

## Vendor Accounting tab as in the provider app

Checked against the provider's Tambah Vendor on 2026-12-16 (read only). The
Data Vendor form (`/vendor`) now ends with the provider's **Accounting** tab,
shown as a group: Debit Account, Credit Account (Hutang) and Credit Account
(Pendapatan), picked from active Perkiraan accounts (`fin_accounts`, labelled
"code | name"), Bagi Hasil (%) (new vendors start at 100) and Komisi (%)
(starts at 0). Both percents take 0 to 100 with up to two decimals (a comma
works as the decimal mark). They are recorded only; no journal uses them yet.
An inactive account is refused. Vendor imports leave these fields untouched.
The vendor list shows the provider's columns: ID, Nama, Nama Kontak, Kontak
(No. Telp), Cabang and Status. The NPWP tab already existed.

The generic master-data form (`ReferenceWorkspace`) learned two field options
for this: `section` (a heading before the first field of each section; fields
without a section come first, with Status) and `defaultValue` (what a new
record starts with).

Migration `20261216000900_vendor_accounting_fields` adds
`debit_fin_account_id`, `payable_fin_account_id`, `revenue_fin_account_id`
(foreign keys to `fin_accounts`), `revenue_share_percent` (default 100) and
`commission_percent` (default 0) to `vendors`. Run `npx prisma migrate deploy`
on the server after pulling. Rollback is a forward fix (drop the three foreign
keys, the three indexes and the five columns in a new migration).

Also compared on the same day, with no change needed: Kabupaten (Kode,
Kabupaten, Initial Airport, Provinsi, Cabang, Status), Perusahaan (Data
Perusahaan, Tanda Tangan Invoice, Data Bank, Dompet Digital, WA Notifikasi)
and Kantor Cabang (Nama, Inisial, Alamat, Kota, Kode Pos, Telp, Fax, Kepala
Cabang, Email, Finance, Marketing, Kontak Kepala, NPWP, Status).

## Master data and Ticketing forms as in the provider app

Checked against the provider's pages on 2026-12-17. Labels, columns and
dropdowns of the master forms (`masterForms` in
`src/features/master-data/contracts.ts`) now follow the provider:

- **Labels:** Kategori Layanan, Jenis Barang, Tipe Kendaraan, Jenis (Jenis
  Trucking), Nama Layanan, Provinsi, Kabupaten, Kecamatan, Kelurahan, Moda and
  Status (M.Shipment Status). Kurir shows **KTP** and **No. Telp**.
- **Kelurahan** has **Jenis** (dropdown Kabupaten / Kota); the list shows
  Kelurahan, Provinsi, Kabupaten, Kecamatan, Jenis and Kode Pos.
- **Layanan Vendor** has **Service Progi** (dropdown Regular / Economy / Next
  Day), shown on the form only.
- **Kendaraan** has no Nama field, as on the provider: it is named by its No.
  Polisi, and the list (Jenis, Nopol, Cabang) is searched by name or No.
  Polisi. The other labels follow the provider (Tahun, Nama STNK, No. STNK,
  STNK Date, Isi Silinder, Warna, Nama Asuransi, Tanggal Habis Asuransi, No.
  Rangka, No. Mesin, Service Trucking, Cabang).
- A master field can now be a fixed dropdown (`options`), rendered by
  `ReferenceWorkspace`; an empty choice is saved as no value.
- **Kurir** has a second address line, **Alamat 2** (provider Address2),
  shown on the form only. Migration `20261217000200_courier_address2` adds the
  nullable `couriers.address2`; rollback: drop the column.
- **Ticketing** (Add Ticket) shows the provider's **Date** (today, read only),
  Priority, Subject, Nama Menu, URL, **Upload File**, **Picture** and Remarks
  (tidak wajib).
  - **Upload File** takes one image; **Picture** takes a count (ex: 1, at most
    5) and **Detail** opens one image box with a Detail note per picture.
  - Images (JPG, PNG or WebP) are compressed in the browser and stored on
    Cloudinary as WebP (`lms/ticket`), so CLOUDINARY_* must be set in `.env`.
    PDF and other files are not accepted.
  - Only the ticket's creator adds them, right after the ticket is saved
    (`addTicketAttachmentAction`, `src/features/ticketing/server/attachments.ts`).
    If an image fails, the ticket stays saved and the form says which image
    did not upload.
  - The ticket detail page shows them under **Upload File dan Picture**.
  - Migration `20261217000400_ticket_attachments` adds `ticket_attachments`
    (kind FILE or PICTURE, soft delete); rollback: drop the table.

Migration `20261217000100_master_provider_fields` adds `villages.area_type`
(Kabupaten or Kota) and `delivery_services.service_progi` (Regular, Economy or
Next Day), both optional with a check on the allowed values. Rollback: drop the
two columns (`ALTER TABLE villages DROP COLUMN area_type; ALTER TABLE
delivery_services DROP COLUMN service_progi;`).

## Invoice reminder and close dates

On an issued invoice (`/finance/invoices/[id]`), the section **Tgl. Pengingat
dan Tgl. Tutup** records two administrative dates next to the due date and the
handover date. Tgl. Pengingat must not be before the invoice date and is filled
with the due date by default. Tgl. Tutup can only be set when the invoice is
paid in full, cannot be in the future, and is cleared automatically when a
payment is reversed. Both dates are columns in the invoice list. They do not
change amounts, journals or AR aging (finance command `invoice.followup`).

Migration `20261216000200_booking_warehouse_invoice_dates` adds these columns.
Run `npx prisma migrate deploy` on the server after pulling. Rollback is a
forward fix (drop the new columns in a new migration).

## Large data: search, reports and imports

These limits keep the busiest screens fast once the database holds years of
AWBs (measured on 500k AWBs, see `docs/LOAD_TEST.md`).

- **Status Pengantaran** shows one date range, by default the last 30 days and
  at most 366 days (`from`/`to` in the address and in the export). A full AWB
  number is still found outside the range. `%` and `_` in the search are plain
  characters. Migration `20261216000300_transaction_search_indexes` adds
  `pg_trgm` trigram indexes on AWB, DO, sender and receiver, and branch + date
  indexes. Run `npx prisma migrate deploy` on the server after pulling. It needs
  permission to `CREATE EXTENSION pg_trgm` (allowed by default on PostgreSQL 13+
  and on Neon). Building the indexes briefly blocks AWB writes (about 7 seconds
  for 500k AWBs locally), so deploy outside busy hours. Rollback is a forward
  fix (drop the indexes in a new migration).
- **Reports** never cut rows silently. Aging AR, Report COD, Rekap Manifest and
  the agent reports stop at 5,000 rows (the agent page shows 1,000) and say
  "Persempit filter laporan"; the Excel export refuses instead of writing a
  partial file. Total rows (Aging AR, agent reports, Rekap Manifest, Gross
  Profit) are summed in SQL over all matching rows, not over the rows shown.
  Shared helpers: `src/features/reports/server/row-limit.ts`.
- **Daftar Booking** pages on the server (50 per page). Booking No. searches
  booking number, DO, sender, receiver and destination; Periode Date filters
  by booking date (Jakarta days).
- **Entry AWB and Booking** pick the customer with a searchable list that loads
  20 customers at a time from the server (`CustomerPicker`), instead of the first
  1,000 customers.
- **Excel imports** keep the 2 MB file limit; the server action body limit is
  3 MB (`next.config.ts`) so a 2 MB file with form overhead is accepted. Sheets
  are read with at most 5,001 rows (`src/lib/excel/bounded-read.ts`); a longer
  sheet is refused with "File lebih dari 5.000 baris".
- **Koli** is at most 999 (`MAX_KOLI` in `src/features/bookings/schemas.ts`)
  on Booking, Entry AWB, AWB import and AWB edit requests ("Koli maksimal 999").
  Koli labels and koli scans build one entry per koli and a label number has at
  most three digits (`AWB-999`); older rows with more koli are treated as 999.

## User account linked to a courier

As in the provider app, Sistem Setting > **Manajemen User** (`/user-management`)
has an optional **Kurir** field on the add and edit form. It links one login
account to one Master Kurir record (Master Data > Divisi Logistik > Kurir); the
link is stored on the account (`auth_users.courier_id`), not on the courier.
The user list shows the linked courier in the **Kurir** column.

- Leave it empty for accounts that are not couriers; clearing it removes the link.
- Only active couriers can be newly linked. A courier that is later set
  inactive stays linked and is marked "nonaktif" in the list.
- One courier can be linked to only one account (unique). The choice list
  hides couriers already linked to another account, and the server refuses a
  second link with a message under the field. Deleting a user releases its
  courier.
- Administrators can pick any courier. Other user managers can pick couriers of
  their own branches or couriers without a branch, as on other courier pickers.
- The link does not change any permission: booking pickup confirmation and
  scans still follow Hak Akses Menu and branch scope as before.

Service: `src/features/identity/server/service.ts` (`assertCourier`,
`getCouriersForAssignment`). Migration `20261216000500_user_courier_link`
adds the column. Run `npx prisma migrate deploy` on the server after pulling.
Rollback is a forward fix (drop the column in a new migration).

## Manajemen User form like the provider app

Sistem Setting > **Manajemen User** (`/user-management`) Tambah and Edit forms
follow the provider's Tambah User Management form, in its order: Code Initial,
Nama Depan, Nama Belakang, Username, Password, Konfirmasi Password, Email,
Foto, Grup User, Customer, Vendor, Marketing, Level, Kurir, Status (aktif),
then the allowed branches (Cabang yang diizinkan). On desktop (`md` and up)
the fields sit two per row in a wider dialog; on a phone they stay in one
column. The form keeps help text short: optional fields say "(tidak wajib)" in
the label instead of a sentence under the input.

- **Required:** Nama Depan, Username, Email, Grup User and, when adding, Password
  with a matching Konfirmasi Password. Everything else is optional.
- **Name:** the full name (`auth_users.name`, used everywhere else) is Nama
  Depan + Nama Belakang. Existing accounts get Nama Depan filled from their
  name by the migration. API callers that still send only `name` keep working.
- **Code Initial:** up to 20 characters, not unique (the provider repeats
  codes across users). The list shows it and the search finds it.
- **Foto:** converted to WebP in the browser and stored on Cloudinary in
  `lms/users` (needs the `CLOUDINARY_*` variables). Replacing or removing it
  deletes the old image. If the upload fails, the user is still saved and the
  form says the photo was not.
- **Customer, Vendor, Marketing, Level:** labels on the account only; they do
  not change permissions or branch access. Non-administrators can pick only
  customers and marketing people of their own branches (or without a branch),
  and only active vendors and marketing people. Only administrators can set
  Level Administrator.
- **Not copied:** the provider's Flag Session column and "Hapus Session
  Android" button (logistik-web has no Android session), and the single Edit
  Branch field (the multi-branch list already covers it).

Service: `src/features/identity/server/service.ts` (`assertProfileLinks`,
`setUserPhoto`), `src/features/identity/server/user-photo.ts`. Migration
`20261216000600_user_management_provider_fields` adds the columns. Run
`npx prisma migrate deploy` on the server after pulling. Rollback is a forward
fix (drop the columns and the `user_level` type in a new migration).

## Daily-flow step numbers

The daily-flow menus show a small faint box with their step number at the
right of the item, in the top menu dropdowns and in the mobile and search
navigation (it replaced the earlier "~" mark on 2026-12-22). Screen readers hear
"langkah N alur harian". The numbers follow the daily work order; the menu order
itself still follows the provider app.

1. Booking (Outbound, Inbound): pickup order, courier pickup, Gudang.
2. AWB (Outbound, Inbound, Print): Entry or Import AWB, print receipt and labels.
3. Manifest (Outbound, Transit, Inbound, Agen, Print): load, depart, arrive, scan inbound.
4. Kurir Kota & Print DRS: delivery to the consignee.
5. Status Pengantaran: track shipments.
6. POD Kembali & Approval: proof of delivery back to the origin branch.
7. COD (Cod List, Kas Terima): COD cash for delivered AWBs.
8. Invoice: customer billing.

It is presentation only and grants no access. The list is `CORE_FLOW_STEPS` in
`src/components/shell/core-flow.tsx`.

## Hiding a menu (for example Deposit Agen)

Sistem Setting > **Page** (`/daftar-menu`, administrators) shows or hides each
menu. The agent menus (Modul / Transaksi Agent with AWB Agent and History
Deposit Agent, Kantor / Agen, Laporan / Laporan Agen) are hidden by default.
Set **Modul / Transaksi Agent** to Tidak to hide the whole agent group, or only
**History Deposit Agent** to hide the deposit history. Hiding only removes the
menu item; a user group that has the agent right in Hak Akses Menu can still
open the page by its address. Remove that right to block access.

## Branch WhatsApp gateway

Office > Perusahaan > WA Notifikasi now includes a branch setup inventory after
selecting a company. It requires `whatsapp_configuration:view` and applies the
current server branch scope. With a configured gateway, select a branch to view
live status. Administrators may connect, display QR and confirm logout.

The optional server-only `WHATSAPP_GATEWAY_URL` and `WHATSAPP_GATEWAY_API_KEY`
settings are documented in `.env.example`. Both can remain empty until the
separate Baileys project is available. Entering them enables gateway requests;
pairing requires explicit connection and a device scan. No message is sent by
the setup panel. No schema migration or Baileys package is required in LMS.
The Baileys project implements [gateway API v1](docs/decisions/WA-01-gateway-api.md).
