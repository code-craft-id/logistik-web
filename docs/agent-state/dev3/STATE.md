## Latest checkpoint: 2026-12-03 19:20 WIB — menu dan dashboard kurir

- Branch `dev3/ready-for-review`; 79eb468 (Excel Divisi dihapus) and this change local until the owner OKs a push.
- Done: BasicDashboard for users without dashboard rights; Dashboard always in menu; no More group; centred menu panels; help topic `dashboard-tanpa-hak`.
- Checks: typecheck pass; lint only pre-existing `prisma/seed-migrasi.mjs`; `npm test` 803/804 (pre-existing `foundation`, same message on HEAD); integration 218/219 (pre-existing `modul-workflows`); build pass; demo_kurir and dev2_admin checked in the browser at 1440px.

## Latest checkpoint: 2026-12-03 18:30 WIB — Excel Divisi Logistik dihapus

- Branch `dev3/ready-for-review`; 918d412 pushed (Vercel success). This change local until the owner OKs a push.
- Done: personnel Excel removed on owner request; help topic "Divisi Logistik" says there is no Excel.
- Checks: typecheck pass; lint only pre-existing `prisma/seed-migrasi.mjs`; `npm test` 803/804 (pre-existing `foundation`); integration 218/219 (pre-existing `modul-workflows`); build pass.

## Latest checkpoint: 2026-12-03 17:45 WIB — help chat data topics

- Branch `dev3/ready-for-review`; 1576848 (Petunjuk) and this commit local until the owner OKs a push.
- Done: 14 help topics on master data and relations (`src/features/help/knowledge-data.ts`).
- Checks: typecheck pass; lint only pre-existing `prisma/seed-migrasi.mjs`; `npm test` 815/816 (pre-existing `foundation`); build pass.

## Latest checkpoint: 2026-12-03 17:10 WIB — Petunjuk: data dan relasi

- Branch `dev3/ready-for-review`; f85b001 and 0a03bc4 pushed (Vercel success). This change is local until the owner OKs a push.
- Done: every template Petunjuk has "Data yang dipakai" and "Hubungan dengan fitur lain" (`src/lib/excel/guide-data.ts`); help topic "Template Excel: Petunjuk, Keterangan dan Pilihan". Standing rule: guides update with every change (DECISIONS.md).
- Checks: typecheck pass; lint only pre-existing `prisma/seed-migrasi.mjs`; unit/UI 810/811 (pre-existing `foundation`); integration 226/227 (pre-existing `modul-workflows`); build pass; all 11 template downloads carry both sections.

## Latest checkpoint: 2026-12-03 16:20 WIB — tidy Excel files

- Branch `dev3/ready-for-review`; by-name dropdowns `f85b001` and the tidy writer are local until the owner OKs a push. No migration, no new dependency.
- Done: side-by-side Keterangan; one tidy writer for every .xlsx (DECISIONS.md "2026-12-03 — Tidy Excel files").
- Checks: typecheck pass; lint only pre-existing `prisma/seed-migrasi.mjs`; unit/UI 808/809 (pre-existing `foundation`); integration 226/227 (pre-existing `modul-workflows`); build pass; importers still read the downloaded templates.
- Pending: owner check in Microsoft Excel; CSV exports; personnel .xls (Dev 1); aging "NAN%" with no invoices.

## Latest checkpoint: 2026-12-03 15:23 WIB — Excel dropdowns by name

- Branch `dev3/ready-for-review`, base `4eff8c5` (pushed, Vercel success for both projects). The by-name change is local until the owner OKs a push. No migration, no new dependency.
- Done: dropdowns on names with the code filled by formula, "kode - nama" where no name column exists, and lists for Status, Asset and Perkiraan (DECISIONS.md "2026-12-03 — Excel dropdowns by name").
- Checks: typecheck pass; lint only pre-existing `prisma/seed-migrasi.mjs`; unit/UI 800/801 (pre-existing `foundation`); integration 226/227 (pre-existing `modul-workflows` Rekap Transaksi); build pass. LibreOffice: choosing a name fills the code; the importer reads it.
- Pending: Microsoft Excel check by the owner; personnel templates (.xls, Dev 1).

## Latest checkpoint: 2026-12-03 14:47 WIB — Excel dropdowns

- Branch `dev3/ready-for-review`, base `a62be05`; dropdown commit is local until the owner OKs a push (this branch deploys Vercel Production). No migration, no new dependency.
- Done: dropdowns from database lists on 8 import templates plus the Customer and Tarif exports (see DECISIONS.md "2026-12-03 — Excel dropdowns"). Checked with openpyxl and a LibreOffice round trip; importers still read every downloaded template.
- Checks: typecheck pass; lint only the pre-existing `prisma/seed-migrasi.mjs` format issue; unit/UI 797/798 (pre-existing `foundation` navigation failure); integration: `finance` test updated for the new hidden sheet (14/14), the only other failure is the pre-existing `modul-workflows` Rekap Transaksi; build pass.
- Pending: open in real Microsoft Excel (not available here); container uses xlsx 0.18.5, repo pins 0.20.3, so smoke-test a template download on staging; Dev 2 review of ba8030e; open dropdown items in DECISIONS.md.

## Latest checkpoint: 2026-12-03 13:59 WIB — Excel templates and AWB import

- Branch `dev3/ready-for-review`, HEAD `6fc0d84` pushed (fast-forward from faaed50 at owner request; this branch deploys Vercel Production, deploy status UNVERIFIED). No migration.
- Done: uniform Petunjuk/Keterangan on 10 import templates; AWB import all-or-nothing with a row/column error list, master code checks, one transaction per file, upload limits, one import per account, max 3 saves at once per process.
- Checks at 6fc0d84: lint (pre-existing seed-migrasi format only), typecheck, unit/UI 791/792, integration 226/227, build pass; both failures also fail at faaed50.
- Pending: Dev 2 review of ba8030e (`service.ts`); Excel dropdowns (TBD, not built); master duplicates and non-numeric Moda dividers (Dev 1); test in real Excel and on staging.
- Owner rule: commits carry no assistant attribution lines or author identity.

## Latest checkpoint: 2026-11-24 — menu parity queue done (real web + sandbox)

- Branch `dev3/ready-for-review`, HEAD after `38f9a19`, NOT pushed (pushing this branch triggers Vercel Production; needs owner go-ahead). Never stage `.github/`, `docs/visualisasi-pribadi-logistik.html`, `logistik_web-demo.sql`.
- Done today: M1 Rekap Transaksi Harian, M2 AWB Tertunda/Termanifest, M3 Report Customer, M4 Harian Kurir by pickup + D-39 courier pickup result, S1/S2 COD (D-40), S3/S4 Agen deposit/komisi (D-41), S5 Laporan Keuntungan (D-42), S6 Share Truck (D-43), action inputs moved into modal dialogs.
- User decisions: M5 Tutorial and M6 Feature Update dropped; M7 Master Data stays one page per group with tabs; M8 Umur Piutang kept.
- New migrations: `20261124000300_booking_pickup_result`, `20261124000400_cod_kas_terima`, `20261124000500_agent_deposit`, `20261124000600_share_truck` (applied to dev and test DBs; not to Neon staging).
- Checks: lint, typecheck, unit 737/737, integration 217/217 (+ modul-workflows 26/26 after last change), `npm run build` pass. 375px checked via 375px iframes in Chrome for the new pages (window resize does not change the viewport).
- Observed real web roles: 14 groups; ADMINISTRATOR has all 228 menu rights and FINANCE has Akunting/Kasir/agent/trucking rights, yet the Akunting menu is hidden even for ADMINISTRATOR, so it is switched off at system/package level, not by role.
- Next: owner approval to push/deploy (staging migrations on Neon first); provider menus not yet in LMS: sewa gudang, inventory/manage resi, SMU/airways/airport, komoditi, transfer tunai approve, global parameter, daily report cashier, Rekap Pengantaran.

## Latest checkpoint: 2026-11-24 — D-37 WhatsApp, D-38 Akunting (sandbox)

- Branch `dev3/ready-for-review`, HEAD `799e027`, pushed. Working tree clean except the unrelated untracked `.github/`, `docs/visualisasi-pribadi-logistik.html`, `logistik_web-demo.sql` (never stage).
- `4a64dc2` D-37: four provider WhatsApp messages (Transaksi to sender/receiver, Shipment Status on Delivered, Delivery Sheet on DRS) with on/off, sent only for customers with WA Notif active, via `whatsapp_outbox` dispatched after commit to the paced gateway (`~/lms-wa-gateway`, 10 s per branch number).
- `799e027` D-38: Akunting menu and features like the sandbox (the real web has no Akunting). Migration `20261124000200_akunting_sandbox` (cost centres, asset categories, assets, bank statements, journal cost centre / customer / vendor, line memo). Menu order Modul, Akunting, Laporan; Invoice under Modul > Keuangan.
- Checks: lint and typecheck pass; unit/UI 734/734; integration finance + akunting + sch01 + whatsapp 29/29; `npm run build` passes; pages verified in Chrome on a local production server (port 3001).
- M1 Rekap Transaksi Harian and M2 AWB Tertunda / Termanifest menus done 2026-11-24.
- Next: menu parity queue in `BACKLOG.md` section A3 (Group 1 first, then Group 2, then Group 3). User rule: real web first, sandbox for the rest; never change the real web.

## 2026-11-21 17:11 UTC — REL-01 Preview verified

- Branch `dev3/ready-for-review`. Deployed source is `3905f610` plus the checked deployment patch. Preview `https://logistik-web-review-preview-softdev8.vercel.app` is Ready and requires Vercel Authentication. The generated deployment is `logistik-qp90cfsnj-softdev8.vercel.app`; branch metadata matches. No GitHub push since the linked Vercel project treats this Git branch as Production.
- PostgreSQL 18.4 to Neon 18.7. Private custom archive verified and copied outside the repo. Restore matched all 83 tables, 1,068 rows, 259 indexes, 80 sequences, 147 foreign keys, CHECK semantics and 36 migration checksums. Applied the reviewed vendor bill migration on staging. Prisma status up to date with 37 migrations and pooled TLS verified. Two existing updated_at defaults remain drift.
- Existing administrator `dev3_admin` confirmed on localhost and Preview. Chrome login, session refresh and dashboard widths 375/768/1440 passed. HTTPS route and asset checks passed. Live limited user verified denied admin access and branch-filtered AWBs, then the temporary user/group were removed.
- npm ci, lint, typecheck, Prisma validation/generate and local/Vercel build passed. Unit/UI 728/728. Guarded local integration suite 190/192 first run; the two tests that timed out passed on targeted rerun with a 60-second test timeout.
- Preview only. No legacy access or Production deployment/database change. See [deployment guide](../../DEPLOY_VERCEL_NEON.md).

## Latest checkpoint: DASH-01 on requested branch (2026-11-21 05:51 UTC)

- Branch `dev3/ready-for-review`, HEAD `338f33e` (`Use Jakarta time across logistics workflows`). DASH-01 changes are uncommitted on the requested branch; lint/typecheck/build pass.
- Existing unrelated untracked files preserved: `.github/workflows/ci.yml` from the earlier GitHub OAuth-scope-rejected push, and `docs/visualisasi-pribadi-logistik.html` (personal guide; not committed). Do not stage either for DASH-01.
- Project owner confirmed D-19 globally: Asia/Jakarta for business dates, periods/cutoffs, generated identifiers and displayed date/time; timestamps remain UTC instants and date-only fields are not timezone-shifted.
- DASH-01 implements user-local Quick Action preferences (server-filtered destinations remain the only choices), dashboard month/year shortcuts with Jakarta dates, dashboard-only annual ranges up to 366 days, yearly chart aggregation by month, and exact raw-status links to scoped Semua Status. No new metric formulas in this slice.
- Source facts: dashboard service already exposes stored status counts, daily AWB counts, and active-assignment AWB pending; current year/month filtering is constrained to 31 days. `customerRevenue` sums `Transaction.biaya`, but that field is not approved as omzet. Transaction has no payment-category source. Success/fail/return and POD-outstanding definitions are not established.
- Business gates remain unchanged: D-07/D-09 for status/outcome/POD buckets; D-11/D-15 for revenue, customer ranking and payment breakdown. No D-ID is promoted by this work. Formal cross-domain review (Dev 2) and owner adoption remain required for any source/status contract change.
- Project owner selected “KPI tunggu definisi” for financial/outcome metrics. This confirms no new metric formula or payment-category model is authorized in this slice.
- `npm run lint` PASS (562 files); `npm run typecheck` PASS; `npx next build --webpack` PASS (109 pages; compiled in 93s); `git diff --check` PASS. No test suite run (not requested).
- Chrome inventory showed the user's `http://localhost:3000/dashboard` tab. Two documented `cua.getTab` calls failed before exposing page contents (`timeoutMs` undefined); visual/responsive review remains UNVERIFIED.
- No merge, push or deployment.

See `RUN_LOG.md` for event history and `BACKLOG.md` for remaining Dev3 scope.
