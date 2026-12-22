# Hak akses per group user: web asli (redlogistik)

Sumber: `https://redlogistik.tracks-app.com/index.php/hak-akses-menu?user=<id>&type=terpilih` (menu terpilih saja).
Dibaca read-only via Chrome, login `IVAN`. Tidak ada perubahan di web asli.

Format: `R` = Read, `I` = Input, `E` = Edit, `D` = Delete. `✓` = dicentang, `-` = tidak dicentang, `MM` = kolom Input berisi teks "Main Menu" (tidak ada CRUD).

## CUSTOMER SERVICE (user=8)

Total 38 menu terpilih.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | customer | ✓ | ✓ | ✓ | - |
| 2 | marketing | ✓ | - | - | - |
| 3 | penjualan | ✓ | - | - | - |
| 4 | stock resi | ✓ | - | - | - |
| 5 | ticketing support | ✓ | ✓ | ✓ | - |
| 6 | customer warehouse | ✓ | - | - | - |
| 7 | transaction | ✓ | MM | | |
| 8 | marketing & sales | ✓ | MM | | |
| 9 | transaksi | ✓ | MM | | |
| 10 | status charter | ✓ | - | - | - |
| 11 | charter | ✓ | MM | | |
| 12 | tarif | ✓ | - | - | - |
| 13 | Rekap Transaksi | ✓ | - | - | - |
| 14 | shipment status | ✓ | - | - | - |
| 15 | customer services | ✓ | MM | | |
| 16 | check transit | ✓ | - | - | - |
| 17 | kedatangan | ✓ | - | - | - |
| 18 | complaint | ✓ | ✓ | ✓ | ✓ |
| 19 | maps | ✓ | - | - | - |
| 20 | pickup order | ✓ | - | - | - |
| 21 | check inbound | ✓ | - | - | - |
| 22 | inventory resi | ✓ | - | - | - |
| 23 | Manifest Outbound | ✓ | - | - | - |
| 24 | status | ✓ | MM | | |
| 25 | module | ✓ | MM | | |
| 26 | Rekap Manifest | ✓ | - | - | - |
| 27 | cek ongkir | ✓ | - | - | - |
| 28 | print awb | ✓ | ✓ | - | - |
| 29 | POD Kembali | ✓ | - | - | - |
| 30 | Cek Resi | ✓ | ✓ | - | - |
| 31 | print manifest | ✓ | ✓ | - | - |
| 32 | Rekap Pengantaran | ✓ | - | - | - |
| 33 | ticketing | ✓ | MM | | |
| 34 | report user cs | ✓ | - | - | - |
| 35 | manifest vendor | ✓ | - | - | - |
| 36 | awb pending | ✓ | ✓ | - | - |
| 37 | awb termanifest | ✓ | ✓ | - | - |
| 38 | Rekap Customer Bulanan | ✓ | ✓ | ✓ | - |

Catatan: `Main Menu` berarti baris induk/grup menu, bukan aksi. Baris dengan MM di kolom Input tidak punya E/D.

## OPERATIONAL (user=9)

Total 30 menu terpilih.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | transaction | ✓ | MM | | |
| 2 | City Courier | ✓ | ✓ | ✓ | - |
| 3 | manifests | ✓ | MM | | |
| 4 | Add Manifest | ✓ | ✓ | ✓ | - |
| 5 | on site | ✓ | ✓ | ✓ | - |
| 6 | Laporan Cabang | ✓ | MM | | |
| 7 | print city courier | ✓ | ✓ | ✓ | - |
| 8 | on site inbound | ✓ | ✓ | ✓ | - |
| 9 | delivery sheet | ✓ | MM | | |
| 10 | shipment status | ✓ | ✓ | ✓ | - |
| 11 | customer services | ✓ | MM | | |
| 12 | check transit | ✓ | ✓ | ✓ | - |
| 13 | operational | ✓ | MM | | |
| 14 | complaint | ✓ | ✓ | ✓ | - |
| 15 | pickup order | ✓ | ✓ | ✓ | - |
| 16 | check inbound | ✓ | ✓ | ✓ | - |
| 17 | Laporan Kurir | ✓ | MM | | |
| 18 | Manifest Outbound | ✓ | ✓ | - | - |
| 19 | module | ✓ | MM | | |
| 20 | Rekap Manifest | ✓ | ✓ | - | - |
| 21 | cek ongkir | ✓ | ✓ | ✓ | - |
| 22 | print awb | ✓ | ✓ | ✓ | - |
| 23 | Pengantaran | ✓ | ✓ | - | - |
| 24 | Cek Resi | ✓ | ✓ | ✓ | - |
| 25 | print manifest | ✓ | ✓ | ✓ | - |
| 26 | Laporan-Laporan | ✓ | MM | | |
| 27 | Rekap Pengantaran | ✓ | ✓ | - | - |
| 28 | manifest vendor | ✓ | ✓ | - | - |
| 29 | awb pending | ✓ | ✓ | ✓ | - |
| 30 | awb termanifest | ✓ | ✓ | ✓ | - |

## COURIER (user=17)

Total 16 menu terpilih.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | transaction | ✓ | MM | | |
| 2 | Harian Kurir | ✓ | ✓ | ✓ | ✓ |
| 3 | on site | ✓ | ✓ | ✓ | - |
| 4 | on site inbound | ✓ | ✓ | - | - |
| 5 | Produktifias Kurir | ✓ | ✓ | ✓ | ✓ |
| 6 | reports branch | ✓ | MM | | |
| 7 | shipment status | ✓ | ✓ | ✓ | - |
| 8 | customer services | ✓ | MM | | |
| 9 | Laporan Kurir | ✓ | MM | | |
| 10 | laporan | ✓ | MM | | |
| 11 | module | ✓ | MM | | |
| 12 | cek ongkir | ✓ | ✓ | ✓ | - |
| 13 | Cek Resi | ✓ | ✓ | ✓ | - |
| 14 | Laporan-Laporan | ✓ | MM | | |
| 15 | booking | ✓ | ✓ | ✓ | - |
| 16 | inbound booking | ✓ | ✓ | ✓ | - |

## MARKETING (user=19)

Total 42 menu terpilih.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | marketing & sales | ✓ | MM | | |
| 2 | Kasir | ✓ | ✓ | ✓ | ✓ |
| 3 | vehicle type | ✓ | ✓ | ✓ | - |
| 4 | Detail Transaksi | ✓ | ✓ | ✓ | ✓ |
| 5 | City Courier | ✓ | ✓ | ✓ | - |
| 6 | manifests | ✓ | MM | | |
| 7 | berangkat | ✓ | ✓ | ✓ | ✓ |
| 8 | customer | ✓ | ✓ | - | - |
| 9 | logistics Area | ✓ | MM | | |
| 10 | marketing | ✓ | ✓ | ✓ | ✓ |
| 11 | Provinsi | ✓ | ✓ | ✓ | ✓ |
| 12 | AR Report | ✓ | ✓ | ✓ | - |
| 13 | customer warehouse | ✓ | ✓ | - | - |
| 14 | laporan jurnal | ✓ | MM | | |
| 15 | Logistics Division | ✓ | MM | | |
| 16 | print city courier | ✓ | ✓ | ✓ | - |
| 17 | branch report | ✓ | ✓ | ✓ | ✓ |
| 18 | slider | ✓ | ✓ | ✓ | ✓ |
| 19 | Rekap Transaksi | ✓ | ✓ | ✓ | - |
| 20 | delivery sheet | ✓ | MM | | |
| 21 | driver | ✓ | ✓ | ✓ | - |
| 22 | reports branch | ✓ | MM | | |
| 23 | shipment status | ✓ | ✓ | ✓ | ✓ |
| 24 | kabupaten | ✓ | ✓ | ✓ | ✓ |
| 25 | customer services | ✓ | MM | | |
| 26 | consignee | ✓ | ✓ | - | - |
| 27 | complaint | ✓ | ✓ | ✓ | - |
| 28 | courier | ✓ | ✓ | ✓ | - |
| 29 | pickup order | ✓ | ✓ | ✓ | - |
| 30 | kecamatan | ✓ | ✓ | ✓ | - |
| 31 | inventory resi | ✓ | ✓ | ✓ | - |
| 32 | agent | ✓ | ✓ | ✓ | - |
| 33 | Kelurahan | ✓ | ✓ | ✓ | - |
| 34 | reports customer | ✓ | MM | | |
| 35 | module | ✓ | MM | | |
| 36 | cek ongkir | ✓ | - | - | - |
| 37 | print awb | ✓ | ✓ | ✓ | - |
| 38 | Vehicles | ✓ | ✓ | ✓ | ✓ |
| 39 | Cek Resi | ✓ | ✓ | ✓ | - |
| 40 | logistics vehicle | ✓ | MM | | |
| 41 | print manifest | ✓ | ✓ | ✓ | - |
| 42 | report customer pengiriman | ✓ | ✓ | ✓ | ✓ |

## CUSTOMER MEMBER (user=20)

Total 2 menu terpilih.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | shipment status | ✓ | ✓ | - | - |
| 2 | Cek Resi | ✓ | ✓ | - | - |

## FINANCE (user=22)

Total 92 menu terpilih. Format: `R I E D` = kolom yang dicentang, `-` = tidak dicentang, `MM` = Main Menu.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | ticketing support | ✓ | ✓ | ✓ | ✓ |
| 2 | laporan jurnal | ✓ | MM | | |
| 3 | transaction | ✓ | MM | | |
| 4 | marketing & sales | ✓ | MM | | |
| 5 | Kasir | ✓ | ✓ | ✓ | - |
| 6 | Detail Transaksi | ✓ | ✓ | ✓ | ✓ |
| 7 | Invoice | ✓ | ✓ | ✓ | ✓ |
| 8 | manifests | ✓ | MM | | |
| 9 | customer | ✓ | ✓ | ✓ | - |
| 10 | m. logistics | ✓ | MM | | |
| 11 | AR Report | ✓ | ✓ | ✓ | ✓ |
| 12 | Add Manifest | ✓ | ✓ | ✓ | ✓ |
| 13 | transaction agent | ✓ | ✓ | ✓ | ✓ |
| 14 | list tutorial | ✓ | ✓ | ✓ | - |
| 15 | on site | ✓ | ✓ | ✓ | - |
| 16 | sewa gudang outbound | ✓ | ✓ | ✓ | ✓ |
| 17 | Laporan Cabang | ✓ | MM | | |
| 18 | AP Report | ✓ | ✓ | ✓ | ✓ |
| 19 | cash payments journal | ✓ | ✓ | ✓ | ✓ |
| 20 | report resi | ✓ | MM | | |
| 21 | sewa gudang inbound | ✓ | ✓ | ✓ | ✓ |
| 22 | on site inbound | ✓ | ✓ | ✓ | ✓ |
| 23 | transaksi | ✓ | MM | | |
| 24 | invoice masuk | ✓ | ✓ | ✓ | ✓ |
| 25 | account receivable | ✓ | MM | | |
| 26 | invoices | ✓ | ✓ | ✓ | ✓ |
| 27 | Rekap Transaksi | ✓ | ✓ | ✓ | ✓ |
| 28 | delivery sheet | ✓ | MM | | |
| 29 | pod return | ✓ | ✓ | ✓ | ✓ |
| 30 | shipment status | ✓ | ✓ | ✓ | - |
| 31 | debt payments | ✓ | ✓ | ✓ | ✓ |
| 32 | customer services | ✓ | MM | | |
| 33 | transfer tunai approve | ✓ | ✓ | ✓ | ✓ |
| 34 | consignee | ✓ | - | - | - |
| 35 | agent | ✓ | ✓ | ✓ | ✓ |
| 36 | Finance Report | ✓ | MM | | |
| 37 | operational | ✓ | MM | | |
| 38 | pembayaran | ✓ | ✓ | ✓ | ✓ |
| 39 | account payable | ✓ | MM | | |
| 40 | report agent | ✓ | MM | | |
| 41 | check inbound | ✓ | ✓ | ✓ | ✓ |
| 42 | trucking order | ✓ | ✓ | ✓ | ✓ |
| 43 | profit report | ✓ | ✓ | ✓ | ✓ |
| 44 | inventory resi | ✓ | ✓ | ✓ | ✓ |
| 45 | master data | ✓ | MM | | |
| 46 | Laporan Kurir | ✓ | MM | | |
| 47 | Manifest Outbound | ✓ | ✓ | ✓ | ✓ |
| 48 | laporan | ✓ | MM | | |
| 49 | piutang | ✓ | MM | | |
| 50 | POD Kembali | ✓ | ✓ | ✓ | ✓ |
| 51 | manifests agent | ✓ | ✓ | ✓ | ✓ |
| 52 | reports customer | ✓ | MM | | |
| 53 | manage resi | ✓ | ✓ | ✓ | ✓ |
| 54 | module | ✓ | MM | | |
| 55 | Rekap Manifest | ✓ | ✓ | ✓ | ✓ |
| 56 | agent transaksi | ✓ | MM | | |
| 57 | cek ongkir | ✓ | ✓ | ✓ | ✓ |
| 58 | finance | ✓ | MM | | |
| 59 | billing type | ✓ | ✓ | ✓ | ✓ |
| 60 | cek inbound agen | ✓ | ✓ | ✓ | ✓ |
| 61 | approval edit transaksi | ✓ | ✓ | ✓ | ✓ |
| 62 | print awb | ✓ | - | - | - |
| 63 | agent transaksi | ✓ | MM | | |
| 64 | histori transaksi | ✓ | ✓ | ✓ | ✓ |
| 65 | laporan detail kurir | ✓ | ✓ | ✓ | ✓ |
| 66 | Cek Resi | ✓ | ✓ | ✓ | ✓ |
| 67 | approve modified awb | ✓ | ✓ | ✓ | ✓ |
| 68 | airways | ✓ | ✓ | ✓ | ✓ |
| 69 | global parameter | ✓ | ✓ | ✓ | ✓ |
| 70 | transaksi agent | ✓ | MM | | |
| 71 | print manifest | ✓ | ✓ | ✓ | ✓ |
| 72 | cashflow | ✓ | ✓ | ✓ | ✓ |
| 73 | accounting | ✓ | MM | | |
| 74 | smu | ✓ | MM | | |
| 75 | Laporan-Laporan | ✓ | MM | | |
| 76 | daily report cashier | ✓ | ✓ | ✓ | ✓ |
| 77 | history edit resi | ✓ | ✓ | ✓ | ✓ |
| 78 | komoditi | ✓ | ✓ | ✓ | ✓ |
| 79 | Rekap Pengantaran | ✓ | ✓ | ✓ | ✓ |
| 80 | void awb | ✓ | ✓ | ✓ | ✓ |
| 81 | gross profit manifest | ✓ | ✓ | ✓ | ✓ |
| 82 | list awb | ✓ | ✓ | - | - |
| 83 | airport | ✓ | ✓ | ✓ | ✓ |
| 84 | Rekap Transaksi Harian | ✓ | ✓ | ✓ | ✓ |
| 85 | tutorial system | ✓ | MM | | |
| 86 | report customer pengiriman | ✓ | ✓ | ✓ | ✓ |
| 87 | manifest vendor | ✓ | ✓ | ✓ | ✓ |
| 88 | detail transactions | ✓ | ✓ | ✓ | ✓ |
| 89 | awb pending | ✓ | ✓ | ✓ | ✓ |
| 90 | awb termanifest | ✓ | ✓ | ✓ | ✓ |
| 91 | Rekap Customer Bulanan | ✓ | ✓ | ✓ | ✓ |
| 92 | detail transaksi inbound | ✓ | ✓ | ✓ | ✓ |

## AGENT (user=25)

Total 65 menu ada, tetapi 0 menu terpilih (filter `Terpilih` kosong). Baris 1–20 sudah dicek visual: semua R/I/E/D tidak dicentang. Baris 21–65 belum dicek visual, tetapi filter `Terpilih` kosong.

## VENDOR (user=27)

Total 228 menu ada, tetapi 0 menu terpilih (filter `Terpilih` kosong). Halaman 1 (baris 1–10) sudah dicek visual: semua tidak dicentang.

## ADMIN CABANG (user=29)

Total 180 menu terpilih (2 halaman). `✓` = dicentang, `-` = tidak dicentang, `MM` = Main Menu. Baris dengan R `-` tetap muncul di filter Terpilih; kolom lain juga kosong.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | vehicle type | ✓ | ✓ | ✓ | ✓ |
| 2 | Kasir | ✓ | ✓ | ✓ | ✓ |
| 3 | general ledger | ✓ | ✓ | ✓ | ✓ |
| 4 | Detail Transaksi | ✓ | ✓ | ✓ | ✓ |
| 5 | City Courier | ✓ | ✓ | ✓ | ✓ |
| 6 | Bg Stacks | ✓ | MM | | |
| 7 | Invoice | ✓ | ✓ | ✓ | ✓ |
| 8 | manifests | ✓ | MM | | |
| 9 | berangkat | ✓ | ✓ | ✓ | ✓ |
| 10 | cash receipts journal | ✓ | ✓ | ✓ | ✓ |
| 11 | customer | ✓ | ✓ | ✓ | ✓ |
| 12 | on site agent | ✓ | ✓ | ✓ | ✓ |
| 13 | logistics Area | - | MM | | |
| 14 | master website | - | MM | | |
| 15 | m. logistics | - | MM | | |
| 16 | Add Manifest | ✓ | ✓ | ✓ | ✓ |
| 17 | transaction agent | ✓ | ✓ | ✓ | ✓ |
| 18 | penjualan | ✓ | ✓ | ✓ | ✓ |
| 19 | price trucking list | ✓ | ✓ | ✓ | ✓ |
| 20 | cashier | ✓ | MM | | |
| 21 | on site | ✓ | ✓ | ✓ | ✓ |
| 22 | stock resi | ✓ | ✓ | ✓ | ✓ |
| 23 | list tutorial | ✓ | ✓ | ✓ | ✓ |
| 24 | moda | ✓ | ✓ | ✓ | ✓ |
| 25 | website identity | ✓ | ✓ | ✓ | ✓ |
| 26 | email | ✓ | ✓ | ✓ | ✓ |
| 27 | website settings | ✓ | MM | | |
| 28 | Laporan Cabang | ✓ | MM | | |
| 29 | pengiriman | ✓ | ✓ | ✓ | ✓ |
| 30 | dashboard share truck | ✓ | ✓ | ✓ | ✓ |
| 31 | add bg stacks | ✓ | ✓ | ✓ | ✓ |
| 32 | ticketing support | ✓ | ✓ | ✓ | ✓ |
| 33 | vendors | ✓ | ✓ | ✓ | ✓ |
| 34 | laporan jurnal | ✓ | MM | | |
| 35 | transaction | ✓ | MM | | |
| 36 | marketing & sales | ✓ | MM | | |
| 37 | Harian Kurir | ✓ | ✓ | ✓ | ✓ |
| 38 | print city courier | ✓ | ✓ | ✓ | ✓ |
| 39 | module website | ✓ | MM | | |
| 40 | transaksi | ✓ | MM | | |
| 41 | on site inbound | ✓ | ✓ | ✓ | - |
| 42 | service category | ✓ | ✓ | ✓ | ✓ |
| 43 | invoice masuk | ✓ | ✓ | ✓ | ✓ |
| 44 | status charter | ✓ | ✓ | ✓ | ✓ |
| 45 | order masuk charter | ✓ | ✓ | ✓ | ✓ |
| 46 | penerimaan | ✓ | ✓ | ✓ | ✓ |
| 47 | charter | ✓ | MM | | |
| 48 | account receivable | ✓ | MM | | |
| 49 | M. Vendor | - | MM | | |
| 50 | branch report | ✓ | ✓ | - | - |
| 51 | Jurnal Umum | ✓ | ✓ | ✓ | ✓ |
| 52 | tarif | ✓ | ✓ | ✓ | ✓ |
| 53 | report laut | ✓ | ✓ | ✓ | ✓ |
| 54 | services delivery | ✓ | ✓ | ✓ | ✓ |
| 55 | Produktifias Kurir | ✓ | ✓ | ✓ | ✓ |
| 56 | invoices | ✓ | ✓ | ✓ | ✓ |
| 57 | slider | ✓ | ✓ | ✓ | ✓ |
| 58 | Rekap Transaksi | ✓ | ✓ | ✓ | ✓ |
| 59 | social media | ✓ | ✓ | ✓ | ✓ |
| 60 | driver | ✓ | ✓ | ✓ | ✓ |
| 61 | delivery sheet | ✓ | MM | | |
| 62 | reports branch | ✓ | MM | | |
| 63 | pod return | ✓ | ✓ | ✓ | ✓ |
| 64 | shipment status | ✓ | ✓ | ✓ | ✓ |
| 65 | print bg stacks | ✓ | ✓ | ✓ | ✓ |
| 66 | debt payments | ✓ | ✓ | ✓ | ✓ |
| 67 | customer services | ✓ | MM | | |
| 68 | services vendor | ✓ | ✓ | ✓ | ✓ |
| 69 | kabupaten | ✓ | ✓ | ✓ | ✓ |
| 70 | transfer tunai approve | ✓ | ✓ | ✓ | ✓ |
| 71 | jurnal kas keluar | ✓ | ✓ | ✓ | ✓ |
| 72 | consignee | ✓ | ✓ | ✓ | ✓ |
| 73 | Neraca | ✓ | ✓ | ✓ | ✓ |
| 74 | Kantor Cabang | ✓ | ✓ | ✓ | - |
| 75 | AP Report | ✓ | ✓ | ✓ | ✓ |
| 76 | check transit | ✓ | ✓ | ✓ | ✓ |
| 77 | kedatangan | ✓ | ✓ | ✓ | ✓ |
| 78 | Memorial | ✓ | ✓ | ✓ | ✓ |
| 79 | cash payments journal | ✓ | ✓ | ✓ | ✓ |
| 80 | Kantor | ✓ | MM | | |
| 81 | report resi | ✓ | MM | | |
| 82 | Logistics Division | ✓ | MM | | |
| 83 | print agent | ✓ | - | - | - |
| 84 | all status | ✓ | ✓ | ✓ | ✓ |
| 85 | outgoing goods | ✓ | ✓ | - | - |
| 86 | adjustment | ✓ | MM | | |
| 87 | pickup order | ✓ | ✓ | ✓ | ✓ |
| 88 | kecamatan | ✓ | ✓ | ✓ | ✓ |
| 89 | check inbound | ✓ | ✓ | ✓ | - |
| 90 | penjualan adjustment | ✓ | ✓ | ✓ | ✓ |
| 91 | profit report | ✓ | ✓ | ✓ | ✓ |
| 92 | trucking order | ✓ | ✓ | ✓ | ✓ |
| 93 | inventory resi | ✓ | ✓ | ✓ | ✓ |
| 94 | ship | ✓ | ✓ | ✓ | ✓ |
| 95 | master data | - | MM | | |
| 96 | Laporan Kurir | ✓ | MM | | |
| 97 | Manifest Outbound | ✓ | ✓ | ✓ | ✓ |
| 98 | laporan | ✓ | MM | | |
| 99 | agent | ✓ | ✓ | ✓ | ✓ |
| 100 | Finance Report | ✓ | MM | | |
| 101 | status | ✓ | MM | | |
| 102 | operational | ✓ | MM | | |
| 103 | pembayaran | ✓ | ✓ | ✓ | ✓ |
| 104 | type truck | ✓ | ✓ | ✓ | ✓ |
| 105 | account payable | ✓ | MM | | |
| 106 | report agent | ✓ | MM | | |
| 107 | buku besar | ✓ | ✓ | ✓ | ✓ |
| 108 | content delivery | ✓ | ✓ | ✓ | ✓ |
| 109 | berita | ✓ | ✓ | ✓ | ✓ |
| 110 | kasir pembayaran | ✓ | ✓ | ✓ | ✓ |
| 111 | courier | ✓ | ✓ | ✓ | ✓ |
| 112 | complaint | ✓ | ✓ | ✓ | ✓ |
| 113 | maps | ✓ | ✓ | ✓ | ✓ |
| 114 | Kelurahan | ✓ | ✓ | ✓ | ✓ |
| 115 | reports customer | ✓ | MM | | |
| 116 | manage resi | ✓ | ✓ | ✓ | ✓ |
| 117 | module | ✓ | MM | | |
| 118 | About | ✓ | ✓ | ✓ | ✓ |
| 119 | Rekap Manifest | ✓ | ✓ | ✓ | ✓ |
| 120 | rugi laba | ✓ | ✓ | ✓ | ✓ |
| 121 | master | ✓ | MM | | |
| 122 | agent transaksi | ✓ | MM | | |
| 123 | merk kendaraan | ✓ | ✓ | ✓ | ✓ |
| 124 | cek ongkir | ✓ | ✓ | ✓ | ✓ |
| 125 | top up saldo | ✓ | ✓ | ✓ | ✓ |
| 126 | umum | ✓ | ✓ | ✓ | ✓ |
| 127 | finance | ✓ | MM | | |
| 128 | billing type | ✓ | ✓ | ✓ | ✓ |
| 129 | Logistics services | ✓ | MM | | |
| 130 | cek inbound agen | ✓ | ✓ | ✓ | ✓ |
| 131 | print awb | ✓ | ✓ | ✓ | ✓ |
| 132 | agent transaksi | ✓ | MM | | |
| 133 | piutang | ✓ | MM | | |
| 134 | POD Kembali | ✓ | ✓ | ✓ | ✓ |
| 135 | laporan detail kurir | ✓ | ✓ | ✓ | ✓ |
| 136 | Cek Resi | ✓ | ✓ | ✓ | ✓ |
| 137 | logistics vehicle | ✓ | MM | | |
| 138 | kategori rugi laba | ✓ | ✓ | ✓ | ✓ |
| 139 | global parameter | ✓ | ✓ | ✓ | ✓ |
| 140 | transaksi agent | ✓ | MM | | |
| 141 | galeri | ✓ | ✓ | ✓ | ✓ |
| 142 | print manifest | ✓ | ✓ | ✓ | ✓ |
| 143 | cashflow | ✓ | ✓ | ✓ | ✓ |
| 144 | Kode Pos | ✓ | ✓ | ✓ | ✓ |
| 145 | accounting | ✓ | MM | | |
| 146 | proses vendor | ✓ | ✓ | ✓ | ✓ |
| 147 | histori transaksi | ✓ | ✓ | ✓ | ✓ |
| 148 | vehicle rates | ✓ | ✓ | ✓ | ✓ |
| 149 | Vehicles | ✓ | ✓ | ✓ | ✓ |
| 150 | Pengantaran | ✓ | ✓ | ✓ | ✓ |
| 151 | Trial Balance | ✓ | ✓ | ✓ | ✓ |
| 152 | Laporan-Laporan | ✓ | MM | | |
| 153 | daily report cashier | ✓ | ✓ | ✓ | ✓ |
| 154 | history edit resi | ✓ | ✓ | ✓ | ✓ |
| 155 | termin | ✓ | ✓ | ✓ | ✓ |
| 156 | rek koran | ✓ | ✓ | ✓ | ✓ |
| 157 | Rekap Pengantaran | ✓ | ✓ | ✓ | ✓ |
| 158 | Cabang | ✓ | ✓ | ✓ | ✓ |
| 159 | m.shipment status | ✓ | ✓ | ✓ | ✓ |
| 160 | booking | ✓ | ✓ | ✓ | ✓ |
| 161 | backup | ✓ | ✓ | ✓ | ✓ |
| 162 | ticketing | ✓ | MM | | |
| 163 | report user cs | ✓ | ✓ | ✓ | ✓ |
| 164 | share truck | ✓ | MM | | |
| 165 | cover | ✓ | ✓ | ✓ | ✓ |
| 166 | list awb | ✓ | ✓ | ✓ | - |
| 167 | kategori account | ✓ | ✓ | ✓ | ✓ |
| 168 | inbound booking | ✓ | ✓ | ✓ | ✓ |
| 169 | report customer pengiriman | ✓ | - | - | - |
| 170 | Rekap Transaksi Harian | ✓ | ✓ | ✓ | ✓ |
| 171 | tutorial system | ✓ | MM | | |
| 172 | manifest vendor | ✓ | ✓ | ✓ | ✓ |
| 173 | detail transactions | ✓ | ✓ | ✓ | - |
| 174 | history delete shipment status | ✓ | ✓ | ✓ | ✓ |
| 175 | awb pending | ✓ | ✓ | ✓ | ✓ |
| 176 | awb termanifest | ✓ | ✓ | ✓ | ✓ |
| 177 | Rekap Customer Bulanan | ✓ | ✓ | ✓ | ✓ |
| 178 | rekap omset harian | ✓ | ✓ | ✓ | ✓ |
| 179 | report profit | ✓ | ✓ | ✓ | ✓ |
| 180 | detail transaksi inbound | ✓ | ✓ | ✓ | - |

## ADMIN PUSAT (user=30)

Total 5 menu terpilih.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | transaction agent | ✓ | ✓ | ✓ | ✓ |
| 2 | account receivable | ✓ | MM | | |
| 3 | account payable | ✓ | MM | | |
| 4 | About | ✓ | ✓ | ✓ | ✓ |
| 5 | accounting | ✓ | MM | | |

## CABANG SUB (user=31)

Total 18 menu terpilih.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | Add Manifest | ✓ | ✓ | ✓ | ✓ |
| 2 | on site | ✓ | ✓ | ✓ | - |
| 3 | transaction | ✓ | MM | | |
| 4 | City Courier | ✓ | ✓ | ✓ | ✓ |
| 5 | manifests | ✓ | MM | | |
| 6 | driver | ✓ | ✓ | ✓ | ✓ |
| 7 | delivery sheet | ✓ | MM | | |
| 8 | customer services | ✓ | MM | | |
| 9 | print city courier | ✓ | ✓ | ✓ | ✓ |
| 10 | check inbound | ✓ | ✓ | ✓ | ✓ |
| 11 | Manifest Outbound | ✓ | ✓ | ✓ | ✓ |
| 12 | operational | ✓ | MM | | |
| 13 | module | ✓ | MM | | |
| 14 | print awb | ✓ | ✓ | ✓ | ✓ |
| 15 | print manifest | ✓ | ✓ | ✓ | ✓ |
| 16 | list awb | ✓ | ✓ | ✓ | ✓ |
| 17 | awb pending | ✓ | ✓ | ✓ | ✓ |
| 18 | detail transaksi inbound | ✓ | ✓ | ✓ | ✓ |

## CUSTOMER (user=32)

Total 19 menu terpilih.

| # | Menu | R | I | E | D |
|---|---|---|---|---|---|
| 1 | transaction agent | ✓ | ✓ | ✓ | ✓ |
| 2 | on site | ✓ | ✓ | ✓ | ✓ |
| 3 | pengiriman | ✓ | ✓ | ✓ | ✓ |
| 4 | Detail Transaksi | ✓ | ✓ | ✓ | ✓ |
| 5 | on site agent | ✓ | ✓ | ✓ | ✓ |
| 6 | customer services | ✓ | MM | | |
| 7 | on site inbound | ✓ | ✓ | ✓ | ✓ |
| 8 | pod return | ✓ | ✓ | ✓ | ✓ |
| 9 | on site add warehouse | ✓ | ✓ | ✓ | ✓ |
| 10 | shipment status | ✓ | ✓ | ✓ | ✓ |
| 11 | bin location | ✓ | MM | | |
| 12 | all status | ✓ | ✓ | ✓ | ✓ |
| 13 | print awb | ✓ | ✓ | ✓ | ✓ |
| 14 | reports customer | ✓ | MM | | |
| 15 | module | ✓ | MM | | |
| 16 | Cek Resi | ✓ | ✓ | ✓ | - |
| 17 | m.shipment status | ✓ | ✓ | ✓ | ✓ |
| 18 | Laporan-Laporan | ✓ | MM | | |
| 19 | detail transactions | ✓ | ✓ | ✓ | ✓ |

## ADMINISTRATOR (user=1)

Total 228 menu terpilih (semua baris, 3 halaman). Dicek visual per halaman.

Pengecualian (Read tidak dicentang, selain itu semua ✓):
- #1 Add Manifest: R kosong, I/E/D ✓
- #204 settings: R kosong, MM

Sisanya ✓ penuh untuk I/E/D pada menu bertipe CRUD; baris `Main Menu` hanya R ✓.

## Status

- Sudah: CUSTOMER SERVICE (user=8), OPERATIONAL (user=9), COURIER (user=17), MARKETING (user=19), CUSTOMER MEMBER (user=20), FINANCE (user=22), AGENT (user=25), VENDOR (user=27), ADMIN CABANG (user=29), ADMIN PUSAT (user=30), CABANG SUB (user=31), CUSTOMER (user=32).
- Sudah: ADMINISTRATOR (user=1, 228 menu).
- JOG (user=34): 0 menu terpilih.
- JOG (user=35): 0 menu terpilih.
- Hanya ada 2 group JOG (user=34, 35). Entri "JOG" ketiga di teks dropdown adalah nilai terpilih, bukan group. Halaman `group-user` web asli: 14 group, CUSTOMER MEMBER tidak ada di daftar itu.
