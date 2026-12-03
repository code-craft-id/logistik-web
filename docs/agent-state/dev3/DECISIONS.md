# Finance decisions — current registry

2026-11-15. Owner explicitly answered **Adopt A+B as written** to the consolidated
FIN-02-contract.md question. Earlier proposal preparation was not approval; this
later answer adopts the bounded target. Current source: PRD and FIN contracts.

| ID | Status | Adopted subset / remaining scope |
|---|---|---|
| D-11 | PARTIAL | Manual final IDR billing, direct sources and explicit actual cost declarations adopted; broader tariff/tax/COD/vendor settlement rules remain TBD |
| D-12 | CONFIRMED (bounded) | FIN-01 P1–P5 lifecycle, receipts/reversals and reconciliation adopted |
| D-13 | CONFIRMED (bounded) | FIN-02 B account/mapping, balanced postings, actual costs, cashflow and period target adopted |
| D-14 | CONFIRMED (bounded) | FIN-02 B accounting dates, completeness and P&L/GP/recap reconciliation adopted |
| D-21 | PARTIAL | Explicit finance rights and same-actor issue/post/reverse/close without mandatory second approver adopted; wider operational approval policy TBD |

Both runtimes implemented and locally verified at7997505. Independent human,
migration and staging/UAT acceptance is still mandatory; not business re-adoption.
No source/event pipeline or DRAFT model grants authority. No historical financial
import or automatic cross-branch cost ownership transfer approved. Actual account
mappings and group rights must be explicitly configured before financial use.

Existing Dev2 updated_at default drift requires coordinator disposition. No
applied migration/model was changed to hide it. REL-01 is not release-approved;
no D-17 or broader business/security decision is promoted by local test results.

## 2026-11-15 13:45 UTC - Finance UI scope
Owner requested FIN-01/FIN-02 presentation polish. No D-ID status, adopted rule, source contract or release gate changed. No backend correctness defect identified in this scoped pass. Browser evidence is synthetic local UI only.

## 2026-11-15 13:58 UTC - Remaining Dev3 presentation scope
Owner requested same polish for remaining Dev3 tasks. Applied to implemented SUP-01/RPT-01/RPT-02 UI, including operational dashboard. No deferred behavior implemented, D-ID/status changed or business/source contract adopted. Existing release restrictions retained.

## 2026-11-16 01:29 UTC - Shared micro presentation
Owner authorized shared-component polish. Existing tokens/primitives retained; no D-ID, business/source contract or release status changed. Shared human review pending before merge.

### 2026-11-16 01:49:40 UTC - accounting navigation boundary
Technical fix only: page-local Suspense contains session-dependent AccountingHomePage during sibling navigation. No new business policy, caching of authority, schema or financial change. Existing business/release decisions unchanged.

## 2026-11-16 — comprehensive RPT migration continuation

D15/D19/D22: PARTIAL. Owner explicitly requests all22report identities plus actual export inspection; previous ROADMAP/NOT NEEDED acceptance retained historically. LP-R09 is now part of the comprehensive reporting objective without another inclusion-approval question; vendor capture/attribution remains BLOCKED_SOURCE. No business rule auto-confirmed. Source-ready quantity/branch-reference contracts implemented under this instruction; source/reconciliation limits and17actual inspected export identities are recorded in DEV3-LEGACY-PARITY-AUDIT.md section11. No VERIFIED_EQUIVALENT or exact migration established.

D11–14/D21: existing FIN A+B adoption unchanged. Legacy GP vendor allocations/trucking, cash/credit categories, invoice receipt/aging and supplier settlement are OBSERVED structures or unresolved rules, not newly approved postings. SUP omission decisions unchanged. Cross-domain code review timing remains final combined review; remaining source/business semantics, not developer availability, block19full report migrations.

## 2026-11-19 / 2026-11-20 — Owner decisions in the Dev 3 session
Recorded from chat; business owner approval, not Dev 2 / finance review.
- Bookings stand alone (not linked to AWBs); pickup flow WAITING / PROGRESS / CANCEL PICKUP.
- Required fields on Entry AWB and booking; automatic numbers shown at once, Manual AWB empties the input.
- SLA = Cek Ongkir Estimasi (largest number) vs AWB-to-receipt days: On Time / Late.
- Report AR: remaining balance in 0-21 / >21-30 / >30 day buckets by invoice age; KETENTUAN from customer Termin; Serah Terima Faktur on invoices.
- RETUR sets status Returned (D-09); resend allowed.
- Import status: codes 2 and 1 only.
- Accounting simplified: Induk instead of Ledger + Parent/Child; Posisi and Rugi Laba sign follow kind; Opening Balance as a balanced journal against equity.
- Dimensi (D-26) and koli scan (D-05) approved; Pindah Manifest waits for D-08.
- 2026-11-20: Asia/Jakarta approved for status-import date validation, invoice-handover future-date validation, and AP Aging month-end status cutoff. Broader D-19 timezone policy remains TBD.
- 2026-11-20: AP Aging includes all vendor bills open at the selected month end, with age calculated through month end; ownership scope follows explicit VendorBill.branchId.
- 2026-11-20: Server recalculates kilo, volume, per-piece chargeable weight, packing fee, and price from each koli's dimensions under D-26; Dev 2 review remains pending.
- 2026-11-21: Initial project-owner approval set Asia/Jakarta as the YYMM basis for automatic AWB numbers; Dev 2 agreed. Superseded later the same day by the system-wide timezone direction below, which also applies Jakarta to booking numbers. D-06 remains PARTIAL for other AWB numbering details.
- 2026-11-21: Project owner superseded the prior bounded timezone exceptions and approved Asia/Jakarta system-wide for business-date defaults, date periods/cutoffs, generated identifiers, and user-facing date/time rendering across modules and reports. UTC remains the timestamp persistence/transport representation; date-only values retain their calendar date. Booking numbering now follows Jakarta as well. D-19 is CONFIRMED globally; D-06 remains PARTIAL for non-timezone AWB numbering details.
Open items: BACKLOG.md.

## 2026-11-21 — Dashboard enhancement gates (DASH-01)

The project owner requested a dashboard comparison-driven enhancement. DASH-01
is limited to personal Quick Action selection among server-authorized links,
Asia/Jakarta month/year navigation, and exact links from raw status counts to
the existing scoped all-status AWB report. These are UI/navigation changes and
do not change metric meaning.

The owner selected “KPI tunggu definisi” when asked whether to derive new
financial/outcome metrics now. This explicitly leaves metric implementation
deferred until the required business definitions are supplied.

Revenue amount/payment breakdown/top-customer revenue and average value remain
blocked by D-11/D-15: Transaction has `biaya` but no modeled payment category,
and `biaya` is not approved as omzet. Shipment Success/Failed/Return/POD
outstanding remain blocked by D-07/D-09/D-15: no complete canonical grouping
or POD outstanding formula is approved. Existing statuses/pending metrics stay
as-is. No new business decision is inferred from the user's feature list.


## 2026-11-21 16:49 UTC — REL-01 Vercel Preview staging

- Technical target selected under the user’s Preview deployment authorization. Preserve the verified source backup and existing administrator; require Vercel Authentication when connecting imported identity data. Existing business decision statuses remain unchanged.

## 2026-11-26 — D-44 dashboard like the real web

- User: "kerjakan yang belum, dashboard juga boleh jadi lebih baik". Built the provider dashboard parts (Ringkasan Eksekutif, Rekomendasi, Notifikasi Penting, Analytics nominal, Top 5 Customer, POD Outstanding) with the OBSERVED rules recorded in PRD D-44. Finance confirmation of D-07/D-09/D-11/D-15 is still open.
- User confirmed Feature Update and List Tutorial stay dropped.

## 2026-11-26 — speed: proxy cookie check, per-request identity cache, list indexes

- User asked for a faster web and waived Dev1/Dev2 approval for this push ("SEKARANG TANPA HARUS IZIN DEV1 SAMA DEV2").
- `src/proxy.ts` now checks only session-cookie presence (`getSessionCookie`, no DB). Every page, Server Action and route handler still validates the session and rights itself; the workspace layout redirects a revoked/expired session to `/login`. Better Auth `cookieCache` stays disabled. Dev 1 should still look at this when convenient.
- `currentIdentity()` is wrapped in React `cache()` (one session + actor lookup per request instead of one per caller).
- `src/app/(dashboard)/loading.tsx` gives every workspace page instant navigation feedback.
- Migration `20261126000100_list_sort_indexes`: name / code indexes for paged master lists (regencies, districts, villages, postal_codes, vendors, customers, consignees). Index-only; rollback = DROP INDEX.

- User (2026-11-26): dashboard money figures are acceptable as long as they come from the database; D-44 accepted for release.

## 2026-11-27 — user requests while away

- Unique codes / numbers listed in RUN_LOG; deleted rows keep their value (existing convention, no partial indexes). Production migration stops before any change if duplicates exist.
- Akunting submenus live under /akunting; Master Data no longer lists Perkiraan.
- Menu simplification: proposal only, not applied without the user's approval.

## 2026-11-27 — open backlog items (owner: "keputusan ada di kita")

Owner delegated these to the team after the assistant proposed them. Not a finance or provider confirmation.

- Build: K3 export for Assets and Kasir (done locally); Assets template/import still to build. Kasir stays export only.
- Keep as built: B7 aging buckets, B8 opening balance journal (finance to confirm account and cut-off before production).
- Wait for evidence: B6 (provider export file with non-zero amounts and One Sheet).
- Defer: B2, B5, K1, N7, E1. Not doing: B3, B4.

## 2026-11-27 — AWB import and customer tariffs (provider templates pasted by the owner)

- AWB Template Import / Import Data on the outbound AWB list. Codes are LMS ids. Destination Code is an LMS branch (provider: kecamatan; B3 not doing). No tariff column in the file, so Grand Total stays empty. All rows are validated first; saving is one AWB at a time and reports failed rows.
- Customer tariffs: Tarif/Kg, Tarif/Koli, Trucking (`customer_tariffs`, migrations 000700 + 000800). "Unique" is the row key per kind: existing number = update. Import is all-or-nothing and branch scoped. Trucking `Service ID` = Trucking Type master; Kg and Koli use Delivery Service.
- Tariffs are reference data only. They are NOT applied to AWB pricing: how Tarif Pertama / Tarif Selanjutnya / MinKg compute is not observed (owner or finance to define).
- Customer Export / Template Import / Import (marketing, tab Customer): "Unique" is the customer id as in the provider note. Existing id = update (blank cells keep stored values); new id = create with that id and move the id sequence past it; more than 10000 above the last id is rejected. Address 2 is joined into the LMS address. Soft-deleted ids cannot be reused.

## 2026-11-27 — Penerima, Kendaraan, vendor price list (templates in local TEMPLATE/, never committed)

- Migration 000900 (additive): consignee district/village/postal code/fax/email; vehicle code/body type/brand/plate color/dimensions; `vendor_tariffs`.
- Penerima: "Unique" = consignee id, same rules as the customer file.
- Kendaraan: "Kode" is the key; Jenis ID = Trucking Type; Type and Merk stored as text (no LMS master; Type ID / Merk ID ignored). Name = Merk + No. Polisi.
- Vendor price list: Asal / Tujuan = LMS branches, Service = Delivery Service, flat price = Next Tarif only. Export follows "TARIF - <vendor>.xls". Not applied to vendor bills.
- New columns are import-only; the consignee and vehicle forms do not edit them (saving a form keeps them).

## 2026-11-27 — follow-up after release 8cb5d20

- "Nomor terakhir (kolom Unique)" for Customer and Penerima ignores sample ids (>= 9,000,000), also when moving the id sequence after an import.
- Button colors (user request): Export = blue (`--info`), Template = amber (`--template`), Import = primary. New tokens in globals.css, variants `export` / `template` on Button.

## 2026-12-03 — Excel import templates and AWB import (owner = Dev 3, this session)

Owner rule for this batch: every decision below is recorded under Dev 3. Source: owner chat 2026-12-03. No provider rule or financial behavior is promoted.

| Item | Status | Decision / consequence |
|---|---|---|
| Template layout | CONFIRMED (owner) | 10 import templates (AWB, Customer, Kendaraan, Penerima, Tarif Kg/Koli/Trucking, Tarif Vendor, Kasir, Asset, Perkiraan, Status) get the same Petunjuk sheet (purpose, steps, column table, rules) and Keterangan sheet (summary table, then one block per code list). Helper `src/lib/excel/template-guide.ts`. Importers still read only the data sheet. |
| Data source | CONFIRMED (owner) | Code lists and Keterangan come from the database (active, not deleted rows; customers by branch scope). No hardcoded lists. |
| Excel dropdowns | CONFIRMED (owner), superseded below | See "2026-12-03 — Excel dropdowns". |
| AWB import, all-or-nothing | CONFIRMED (owner chose A) | Supersedes the 2026-11-27 line "saving is one AWB at a time and reports failed rows". One bad row cancels the whole file; nothing is saved. |
| AWB import error list | CONFIRMED (owner) | Every problem is listed under the upload: row, Excel column letter, header (repeated headers named "Pengirim: Name" / "Penerima: Name" / "Dimensi: Connote No."), short reason. Sorted by row, then column. Re-upload after editing is safe because nothing was saved. |
| AWB import checks before save | DONE (engineering) | Required fields, formats, Connote duplicate in file and in DB, branch access, every master code exists and is active (branch, courier, moda, service, Doc/Pack, payment type; courier and customer use the same branch scope as `createTransaction`), Moda divider must be a positive number when dimensions are given, koli = number of dimension rows. |
| AWB import save | DONE, Dev 2 review PENDING | Whole file saved in one database transaction (`createTransaction(input, actor, { tx })`, commit ba8030e changes Dev 2's `service.ts`). Form path unchanged. |
| Upload and load limits | DONE (engineering) | Excel signature required (XLSX zip / XLS OLE); first sheet only, no formulas/HTML; max 5000 sheet rows (rejected, not cut); max 200 AWB; one import per account at a time (Postgres transaction-level advisory lock, safe with the Neon pooler); max 3 imports saving at once per server process, others wait up to 20 s; save timeout 30 s. |
| Destination = LMS branch | CONFIRMED (owner, 2026-11-27) | Unchanged: provider kecamatan is not built (B3 not doing). Earlier chat wording "blocked by D-27" was wrong. |
| Master data quality | TBD (Dev 1) | Duplicate service names (EXPRESS/Express, REGULER/Reguler, two "Trucking") and Moda dividers that are not numbers block correct lookups. Local seed modes use `FAKE-UNITS-TBD`; production values not checked. |
| Commit identity | CONFIRMED (owner rule, 2026-11-27 and 2026-12-03) | Commits carry no assistant attribution lines and no assistant author identity. |

## 2026-12-03 — Excel dropdowns (owner = Dev 3)

Source: owner chat 2026-12-03 ("Yang bisa pakai dropdown terapkan, pakai yang buatan sendiri"). No new dependency.

| Item | Status | Decision / consequence |
|---|---|---|
| Writer | CONFIRMED (owner) | Own small writer `src/lib/excel/dropdowns.ts`: SheetJS writes the workbook, then list data validation is added to the data sheet XML inside the .xlsx through SheetJS's bundled zip (CFB). No exceljs. |
| Where the choices live | DONE (engineering) | One hidden sheet "Pilihan", appended after all other sheets (importers read the first sheet). One column per list title. Lists with no rows get no dropdown. |
| Templates with dropdowns | DONE | AWB (Pickup Kode incl. 0, Origin/Destination, Customer, Moda, Service, Doc/Pack, Asuransi Y/N, Jenis Pembayaran); Customer template and export (Kabupaten, Marketing, Branch, Termin, POD 0/1); Tarif Customer Kg/Koli/Trucking template and export (Customer, Service/Jenis Trucking, Moda, Asal, Tujuan); Tarif Vendor template (Vendor, Service, Moda, Asal, Tujuan); Kendaraan (Jenis ID, Branch ID); Consignee (Customer ID, Branch, Kabupaten); Kasir (No. Akun, Posisi D/K); Perkiraan (Jenis, Kas/Bank, Tampil, Aktif). |
| Strict vs warning | DONE (engineering) | Code columns refuse a typed value outside the list ("stop"). Columns whose importer also accepts other spellings (Y/N also 1/0/YA, lowercase Jenis, D/K) only warn. |
| Not given dropdowns | OPEN | Status import Status (accepts any M.Shipment Status code, not only 1/2); Asset Kategori and Kode Cabang, Perkiraan category/parent/branch codes (templates load no master list today; adding queries is a separate change); Driver/Kurir/Marketing (Dev 1, written as .xls, which this writer does not handle). |
| Server checks | UNCHANGED | A dropdown only helps while typing; a pasted value skips it. Every importer still validates every value. |

## 2026-12-03 — Excel dropdowns by name (owner = Dev 3)

Source: owner chat 2026-12-03 ("kenapa dropdown di Destination Code, bukan Destination ... terapkan di semua template excel"). Supersedes the code-only dropdown rows of the section above where they differ.

| Item | Status | Decision / consequence |
|---|---|---|
| Name columns | CONFIRMED (owner) | Where the provider layout has a name column next to the code column (AWB Pickup BY, Origin, Destination, Customer, Moda, Service, Doc/Pack, Jenis Pembayaran; Customer Kabupaten; Tarif Service, Moda By, Asal Code (Branch Office), Tujuan; Kendaraan Jenis, Branch; Kasir Nama Akun), the dropdown lists names and a formula writes the code into the code column the importer reads. Layout and importer columns unchanged. |
| Duplicate names | DONE (engineering) | Names shared by two items (case-insensitive) show " (kode)", e.g. "Trucking (5)" and "Trucking (1)". The master duplicates themselves remain a Dev 1 item. |
| Code columns without a name column | DONE (engineering) | The dropdown shows "kode - nama" (Customer Marketing/Branch/Termin, Tarif ID Customer, Tarif Vendor, Consignee, Status, Asset Kode Cabang, Perkiraan category/parent/P&L/branch codes). Importers read the part before " - " (`codeOf`); a bare code still works, so these warn instead of refusing. |
| Existing values | DONE (engineering) | Export rows and sample rows keep their code as the formula's fallback, so an unknown or empty name never wipes a stored code. |
| All templates | DONE except personnel | Status, Asset and Perkiraan templates now load their lists from the database. Driver/Kurir/Marketing stay without dropdowns: the provider format is .xls and the importer accepts only .xls (Dev 1); this writer handles .xlsx only. |
| Sheet Keterangan | INFO | Reference only; importers never read it. The hidden "Pilihan" sheet must stay, the dropdowns and formulas use it. |

## 2026-12-03 — Tidy Excel files and side-by-side Keterangan (owner = Dev 3)

Source: owner chat 2026-12-03 ("Keterangan ... kesamping", "Export excel bisa nggak rapih semuanya").

| Item | Status | Decision / consequence |
|---|---|---|
| Keterangan layout | CONFIRMED (owner) | Code lists sit side by side (Code, Nama, gap), title and "Dipakai di kolom" above each, header row frozen. Replaces the stacked lists and the contents table. |
| One Excel writer | DONE (engineering) | `src/lib/excel/tidy.ts` (`writeXlsx`) writes every .xlsx: templates, exports and reports (aging, AP aging, rekap transaksi/manifest, report customer, COD, laba, rugi laba, agen, status pengantaran, Perkiraan). Styles are added to the finished .xlsx (SheetJS Community writes none); cell values never change. |
| Look | DONE (engineering) | Header rows bold with a light fill and thin border, frozen while scrolling (not when a sheet repeats its header per block); titles bold and larger; TOTAL / HASIL AKHIR / JUMLAH rows bold; columns sized to content where a report set no widths (reports with provider widths keep them). Petunjuk wraps the column table. |
| Header detection | DONE (engineering) | First all-text row with two or more cells near the top; a following row with more labels (group row + column names) joins it. Sheets can set their look explicitly (`setLook`). |
| Not changed | OPEN | CSV exports (AWB status/all-status, transaction details) stay CSV; Driver/Kurir/Marketing (.xls, Dev 1). Aging shows "NAN%" when there is no invoice (pre-existing, not part of this change). |


## 2026-12-03 — Panduan ikut setiap pembaruan; Petunjuk menjelaskan data dan relasi (owner = Dev 3)

Source: owner chat 2026-12-03 ("Panduan buatkan lebih lengkap dari penjelasan data ini untuk apa, hubungan antar fitur", "Setiap pembaruan, panduan juga perbarui").

| Item | Status | Decision / consequence |
|---|---|---|
| Standing rule | CONFIRMED (owner) | Every change that alters what a user sees or does also updates the guides in the same commit: the Petunjuk sheet of affected Excel templates (`GuideSpec`, `src/lib/excel/guide-data.ts`) and the in-app help (`src/features/help/knowledge.ts`). |
| Petunjuk sections | DONE (engineering) | New "DATA YANG DIPAKAI" table (Data, Diambil dari menu, Untuk apa di file ini, Hubungan dengan fitur lain) and "HUBUNGAN DENGAN FITUR LAIN" (what happens after import) on all 10 template guides. Master descriptions live once in `guide-data.ts`. Text states current behavior only (for example Tarif Customer/Vendor not yet used for pricing, asset depreciation not posted). |
| Help chat data topics | DONE (engineering) | Owner asked the fuller data/relation guide for the help chat AI. `src/features/help/knowledge-data.ts` adds 14 topics (setup order, data relation map, cabang, area, divisi, layanan/moda, jenis barang/biaya/termin, kendaraan, vendor, shipment status, customer/penerima, three tariff kinds, akun/cost centre, nonaktif vs hapus), appended to `helpEntries` so both the AI material and the local search use them. Current behavior only; unused tariffs stated as such. |

## 2026-12-03 — Excel Divisi Logistik dihapus (owner)

Source: owner chat 2026-12-03 ("Fitur excel di divisi logistik hilangkan").

| Item | Status | Decision / consequence |
|---|---|---|
| Personnel Excel | CONFIRMED (owner) | Template download and .xls import for Marketing, Driver and Kurir removed: UI tools, route `/logistics/division/template/[kind]`, server actions, service, spreadsheet parser, contracts and their tests. Records are added one by one with Tambah. Supersedes the personnel import in `docs/decisions/DEV1-2026-10-25.md` (Dev 1 record left unchanged; Dev 1 to be told). No schema or data change; existing personnel and audit events stay. |

## 2026-12-03 — Menu dan Dashboard untuk kurir / grup tanpa hak Dashboard (owner)

Source: owner chat 2026-12-03 with photos (kurir vs administrator: kurir menu dropdown wrong, "ubah menu jadi tengah", kurir dashboard looks like the old view).

| Item | Status | Decision / consequence |
|---|---|---|
| Kurir dashboard | DONE (owner request) | Users without `dashboard_report.view` no longer get the FND-03 "UI preview" overview; they get `BasicDashboard`: title plus Quick Action of every page their group may open (same filtered menu as the header), no statistics. Statistics rules unchanged. |
| Dashboard menu item | DONE | Dashboard is always in the menu for an active signed-in user (it was hidden without `dashboard_report`). Inactive or anonymous actors still get no menu. |
| More / previews | DONE | Signed-in non-admin users now get only the primary (provider) menu, like administrators; the "More" group (More previews, Provider inventory) is gone. Ticketing, already off the admin menu, is consistently off for everyone. |
| Menu panels | CONFIRMED (owner) | Desktop menu panels open centred on the screen right under the header (`fixed top-15 left-1/2`), so menus near the edge are not cut off. |

| Quick Action look | DONE (owner request "lebih menarik, tambah icon") | Each Quick Action tile shows a lucide icon chosen from its href (`quickActionIcon`, fallback grid icon), a chevron, and a hover/focus state; the whole tile stays one link. Order, filtering and Atur menu unchanged. Help topics `dashboard` and `dashboard-tanpa-hak` mention the icons. |
| Menu row and panels | CONFIRMED (owner, supersedes "Menu panels" above) | Owner meant the menu row, not the panels: the desktop menu row is centred in the header (`flex-1 justify-center` between logo and icons), so hidden groups leave no gap; each dropdown opens under its own trigger again (item `relative`, panel `left-1/2 -translate-x-1/2`). Checked kurir and admin at 1280/1440: no panel cut off. |

## 2026-12-03 — Excel Divisi Logistik dikembalikan (owner)

Source: owner chat 2026-12-03 listing the provider pages with Excel import (Customer + tarif, Penerima, Pemasaran, Driver, Kurir, Kendaraan, Kabupaten, Vendor, On Site Outbound/Inbound, Status Pengantaran): "yang divisi adakan lagi fiturnya".

| Item | Status | Decision / consequence |
|---|---|---|
| Personnel Excel | CONFIRMED (owner, supersedes "Personnel Excel" removal above) | Commit 79eb468 reverted: Download Template and Import (.xls, 512 KB, 500 rows, all-or-nothing) for Pemasaran, Driver and Kurir are back, with route `/logistics/division/template/[kind]`, actions, service, parser and tests. Matches `docs/decisions/DEV1-2026-10-25.md` again (Dev 1 no longer needs to be told of a removal). Help topic `data-divisi` describes the Excel tools. No schema or data change. |
| Rest of the owner's list | NOTED | Customer + Tarif/Kg/Koli/Trucking, Penerima, Kendaraan, Vendor (plus Export Tarif vendor), On Site Outbound/Inbound and Status Pengantaran already have template/import. Kabupaten import is not checked in this change. |

## 2026-12-03 — Rekap Transaksi: jumlah data; wilayah seluruh Indonesia

| Item | Status | Decision / consequence |
|---|---|---|
| Rekap count | DONE (owner request) | Rekap Transaksi page has "Lihat jumlah data" (GET to the page itself, view rights + branch check): AWB (active), Hari (= sheets), Cabang tujuan, AWB dihapus. Excel unchanged. `recapCount` in `features/reports/recap/server/recap.ts`, integration test added. |
| Voided-only days | OPEN, owner asked | Owner asked to "fix" days whose AWBs are all voided. Current behaviour is deliberate: provider sample had zero-total sheets, code comment, help text and integration test encode it. Not changed until owner chooses: keep provider behaviour, or skip such days (deviation from provider). |
| Area data size | ANSWERED | Full Indonesia (~38 / 514 / ~7.2k / ~83k / ~83k) is fine: area lists page and count on the server; no form or template loads districts, villages or postal codes as a full list (consignee template lists regencies only, 514 rows). Kabupaten import still absent. |

## 2026-12-03 — Data wilayah Indonesia hanya Aktif/Tidak aktif (owner)

Source: owner chat 2026-12-03: "data wilayah indonesia itu cuma bisa di on off nggak bisa edit atau delete".

| Item | Status | Decision / consequence |
|---|---|---|
| Area data rights | CONFIRMED (owner) | Provinsi, Kabupaten, Kecamatan, Kelurahan and Kode Pos (`areaKinds`): no add, edit or delete in UI or server. Server: `save` with no id and `remove` throw `AREA_READ_ONLY` 403; `save` with an id changes only `status` (other fields ignored), with version conflict check, update permission, administrator rule and audit event. UI: `statusOnly` definitions show Nonaktifkan / Aktifkan per row; Tambah, Edit, Hapus hidden. |
| Loading the data | OPEN | The Indonesian data must be loaded by the system (seed/migration or a future import). Inactive areas are still accepted by customer/consignee imports (they check `deletedAt` only); whether inactive should block new use is not decided. |
| Ownership | NOTE | Master Data is Dev 1's domain; owner decision recorded here under Dev 3 per "Semua keputusan ditumpuk jadi dev3". Dev 1 to be told. |

## 2026-12-03 — Data wilayah Indonesia dimuat otomatis (owner)

Source: owner chat 2026-12-03: "fiturnya gitu aja, bisa tapi otomatis migrate data dari seluruh indonesia"; owner chose "Tambah kolom Kode" over names only.

| Item | Status | Decision / consequence |
|---|---|---|
| Area data load | DONE (owner) | Migration `20261203000100_wilayah_indonesia` adds nullable unique `code` (VARCHAR 13) to provinces, regencies, districts, villages and loads Kepmendagri No 300.2.2-2138/2025 data from github.com/cahyadsn/wilayah (38 / 514 / 7,285 / 83,762) plus 10,632 distinct postal codes from github.com/cahyadsn/wilayah_kodepos. Both MIT; notice kept in the migration header. Runs with `prisma migrate deploy` on deploy (~3 s locally). |
| Existing rows | DONE | Kept. A row without code gets the official code only when its name matches exactly one official name at that level and exactly one live row (case-insensitive); otherwise the official row is inserted beside it. Customers/consignees keep their references. Rerun inserts nothing. |
| Hierarchy D-27 | OPEN (unchanged) | No parent foreign keys added; the code shows the parent (11.01 under 11). Postal codes stay a flat list (no link to villages). |
| UI | DONE | Area lists show Kode; search matches name or code prefix. Still only Aktifkan/Nonaktifkan. |
| Review | NOTE | Schema change in Dev 1's domain (master-data.prisma) and a ~4 MB data migration: Dev 1 / migration coordinator review before production. Back up before deploy as usual. |
| Kode column | CONFIRMED (owner, refines "UI" row above) | Owner: "Kolom kode nggak ditampilkan". Area tables no longer show Kode; the code stays stored and search still matches a code prefix. |

## 2026-12-03 — Area Logistik CRUD dikembalikan (owner)

Source: owner chat 2026-12-03: "Balikan semua area logistik crud".

| Item | Status | Decision / consequence |
|---|---|---|
| Area CRUD | CONFIRMED (owner, supersedes "Area data rights" above) | Commit 50338a8 reverted: Provinsi, Kabupaten, Kecamatan, Kelurahan and Kode Pos are again add / edit / delete / status like other shared masters (administrator + permission). The Kepmendagri data, hidden code and code search from 76dfe85 / 067a7bb stay; rows added by hand have no code. |
| Owner schema 9b3e52d | NOTED | Owner added `initial_airport`, `province_id`, `branch_id` to regencies from their terminal; not wired into forms by Dev 3 (owner is editing). |

## 2026-12-03 — Wilayah Langkah 1: form Kabupaten (NEXT-STEPS-WILAYAH.md)

| Item | Status | Decision / consequence |
|---|---|---|
| Kabupaten fields | DONE | Form and list show Initial Airport (text, max 10, stored upper-case, empty = null), Provinsi (choice `province`, active only) and Cabang (choice `branch`). Server validates both references in the same transaction; an unchanged link to a since-inactive province/branch may stay (vehicle pattern). Choices endpoint allows `regency: ["province", "branch"]`. |
| Kode column | KEPT HIDDEN | NEXT-STEPS lists "Kode" among the provider columns, but the owner said earlier "Kolom kode nggak ditampilkan"; the code stays hidden and searchable. Ask owner if the provider column should come back. |

## 2026-12-04 — Wilayah Langkah 2: Excel Kabupaten

| Item | Status | Decision / consequence |
|---|---|---|
| Template | DONE | `/logistics/areas/regency-file`: Data (Unique No, Nama Kabupaten, Branch Group, Status), Petunjuk (with the provider sentence "Silakan kode nya mengikuti kode yang ada di menu master kantor cabang" and example 1 / Kabupaten Gianyar / 1 / Y), Keterangan (Cabang), Pilihan; Branch Group has a "kode - nama" dropdown. No sample row on Data, so an untouched upload adds nothing. |
| Import key | ASSUMPTION, owner to confirm | Unique No is the provider's own number, not an LMS id: only checked for duplicates in the file. The key is the regency name, case-insensitive: one match = update (name, status, branch), no match = create, several matches = refused. Branch Group = LMS branch id (as in the other templates), must be active. Provider names without "Kabupaten"/"Kota" (e.g. "Gianyar") will NOT match the Kepmendagri rows and will be added as new rows: decide before Langkah 5 whether to match without the prefix. |
| Duplicate check | DEVIATION | NEXT-STEPS asks "duplikat nama per provinsi"; the provider template has no province column, so duplicates are checked per file and against all live regencies. |
| Rights / audit | DONE | Administrators with regency create rights only (shared master rule); each row writes REFERENCE_CREATED / REFERENCE_UPDATED. One transaction per file. |
| Import key (update) | CONFIRMED (owner 2026-12-04, refines "Import key" above) | With no exact match, a file name without prefix is compared without "Kabupaten" / "Kota" (and "Administrasi"); one match is updated (official name kept), two (Kabupaten and Kota Bandung) are refused with both names. ~25 bare names are ambiguous in the Kepmendagri data. |
| Postal code link | CONFIRMED (owner 2026-12-04) | Langkah 3: `villages.postal_code_id` → the distinct `postal_codes` rows (one postal code per village, one code shared by many villages). Table stays ~10.6k rows. |

## 2026-12-04 — Wilayah Langkah 3a: hirarki wilayah (skema dan UI)

| Item | Status | Decision / consequence |
|---|---|---|
| Migration | DONE | `20261203200000_area_hierarchy`: nullable, indexed, ON DELETE RESTRICT FKs `districts.regency_id`, `villages.district_id`, `villages.postal_code_id`. Back-fill by Kemendagri code prefix only (province = code[:2], regency = code[:5], district = code[:8]); also fills the empty `regencies.province_id` of coded rows. Postal code per kelurahan from wilayah_kodepos (83,762 pairs, none with two codes), joined to the oldest live `postal_codes` row with that code. Only NULL links are filled; re-running changes nothing. Local: all coded rows linked; 30 uncoded districts / villages and 30 uncoded regencies stay unlinked (no name guessing). |
| D-27 | UPDATED | PRD D-27 "flat v1" replaced by the owner's coded hierarchy (NEXT-STEPS-WILAYAH). DRAFT hierarchy guards in master-data.prisma and the SCH-01 test now name the owner decision. Dev 1 (domain owner) should be told. |
| UI | DONE | Kecamatan form: Kabupaten choice. Kelurahan form: Kecamatan choice (label "Kecamatan, Kabupaten" since names repeat) and Kode Pos choice (search by leading digits). Tables: Kecamatan = Provinsi / Kabupaten / Kecamatan; Kelurahan = Provinsi / Kabupaten / Kecamatan / Kelurahan / Kode Pos. New optional `columns` on the reference definition for read-only chain columns. Unchanged links to since-inactive rows may stay (regency pattern). |
| Excel | NEXT (3b) | No provider column evidence for Kecamatan / Kelurahan templates; 3b follows the Kabupaten pattern with an explicit parent column, as an ASSUMPTION for the owner to confirm. |

## 2026-12-04 — Wilayah Langkah 3b: Excel Kecamatan dan Kelurahan

| Item | Status | Decision / consequence |
|---|---|---|
| Templates | DONE | `/logistics/areas/district-file` (Unique No, Nama Kecamatan, Kode Kabupaten, Status) and `/logistics/areas/village-file` (Unique No, Nama Kelurahan, Kode Kecamatan, Kode Pos, Status); Petunjuk, Keterangan, "kode - nama" dropdown on the parent column. Kelurahan template ~650 KB (7.3k kecamatan, labelled "nama, kabupaten"). |
| Import key | ASSUMPTION, owner to confirm | No provider template observed for these levels. Parent code (LMS id) is required and must be active; a row matches by name (case-insensitive) inside that parent only, because names repeat nationwide. Match = update name/status (and postal code); no match = create under that parent; two matches refused. The parent itself is never changed by a file. |
| Kode Pos | DONE | Optional; must exist and be active in the Kode Pos tab (oldest live row with that code); unknown code refuses the file; empty keeps the stored one. |
| Rights / audit | DONE | Administrators with create rights for the level; one transaction per file; REFERENCE_CREATED / REFERENCE_UPDATED per row. |

## 2026-12-04 — Wilayah Langkah 4: Kode Pos

| Item | Status | Decision / consequence |
|---|---|---|
| List | DONE | Kode Pos table shows Id (database row id) and Kode Pos, as the provider. |
| Uniqueness | DEVIATION from NEXT-STEPS text, per owner | NEXT-STEPS says "code unik per kelurahan, bukan global"; the owner chose "Kode pos di kelurahan" (2026-12-04): one distinct postal_codes row per code, linked from villages.postal_code_id, so a code is shared and not repeated per kelurahan. No unique index added (existing manual rows may repeat a code). |

## 2026-12-04 — Owner: Kelurahan tanpa Excel, Id Kode Pos disembunyikan

Source: owner chat 2026-12-04: "Kelurahan nggak ada fitur excel", "Id kode pos nggak usah ditampilkan", "crud area logistik kembalikan".

| Item | Status | Decision / consequence |
|---|---|---|
| Kelurahan Excel | CONFIRMED (owner, supersedes Langkah 3b for Kelurahan) | Village template, route `/logistics/areas/village-file` and import removed; Kelurahan is maintained with Tambah / Edit only. Kecamatan import stays (`src/features/imports/server/districts.ts`). |
| Kode Pos Id | CONFIRMED (owner, supersedes Langkah 4 "List") | Kode Pos table shows Kode Pos only again; no Id column. |
| Area CRUD | CONFIRMED (unchanged) | Tambah / Edit / Hapus / status stay on all five area tabs (b093c3a). |

## 2026-12-04 — Owner: hanya Kabupaten yang punya Excel di Area Logistik

Source: owner chat 2026-12-04: "Kecamatan nggak ada fitur excel, di area logistik cuma kabupaten yang ada fitur excel".

| Item | Status | Decision / consequence |
|---|---|---|
| Kecamatan Excel | CONFIRMED (owner, supersedes Langkah 3b) | District template route, import and test removed. Provinsi, Kecamatan, Kelurahan and Kode Pos are maintained with Tambah / Edit only; Kabupaten keeps Template Import + Import. Hierarchy links and forms from Langkah 3a stay. |

## 2026-12-04 — Template Kabupaten mengikuti template web asli

Source: owner screenshot of the provider Template Import Kabupaten, 2026-12-04 (OBSERVED).

| Item | Status | Decision / consequence |
|---|---|---|
| Header | DONE | Provider header is "Unique No." (with dot) under a "Kabupaten" title row. LMS template now writes the same; import reads "Unique No." and still accepts the older LMS "Unique No". |
| Layout | DONE | Notes beside the table as provider: "Ket:", "1. Branch Group Silakan kode nya mengikuti kode yang ada di menu master kantor cabang", "2. Status Y=aktif, N=nonaktif", Contoh Pengisian 1 / Gianyar / 1 / Y. Side notes are ignored by the import. Branch Group dropdown now from row 3. The provider's example header shows "zz" for Branch Group (provider typo); LMS writes "Branch Group". |
| Langkah 5 | OPEN | A provider export with filled rows is still needed to load Branch Group per kabupaten; the template screenshot has no data. |
