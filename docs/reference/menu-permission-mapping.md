# Pemetaan hak akses menu: web asli vs web kita

Status: OBSERVED, belum CONFIRMED. Pemetaan dibuat dari nama menu, bukan dari perilaku.

- Sumber web asli: `hak-akses-menu?user=1&type=terpilih` (ADMINISTRATOR, 228 menu). Lihat `real-web-group-permissions.md`.
- Sumber web kita: `permissionResources` di `src/features/identity/permissions.ts` (58 resource).
- Aksi: Read/Input/Edit/Delete (asli) setara view/create/update/delete (kita).
- Kolom Status: `ADA` = resource jelas sama; `MUNGKIN` = dicakup resource yang lebih umum, perlu konfirmasi; `TIDAK` = tidak ada resource.
- Baris `Main Menu` (MM) di web asli hanya pengelompokan navigasi. Web kita tidak punya padanan; tidak dihitung.

## Kenapa ada hak akses tapi menu tidak tampil (OBSERVED)

Halaman `menu-management` web asli (dibaca saja, tidak diubah) punya setelan paket:

- Variant: Starter / **Medium (terpilih)** / Reguler / Normal / Hemat Micro
- Coverage: All / Kabupaten / **Kecamatan (terpilih)** / Kelurahan
- Deposit Agent: Y / **N (terpilih)**
- 25 Users, Ext. Users 99999

Bukti lebih kuat: halaman `index.php/page` ("List Menu", 228 baris) punya kolom Nama Menu, Icon, Parent, Urutan Menu, Type Menu (main/page), **Tampil (Y/N)**. Contoh: `accounting` Tampil=N, jadi anaknya (`Daftar Akun`, `assets`) tidak tampil walau anaknya Y. `Bg Stacks` N, `airport` N, `airways` N. Aturan yang terlihat: menu tampil jika dirinya dan semua parent Tampil=Y. Variant mungkin filter tambahan.

Dugaan awal: sidebar difilter oleh paket ini. Menu gudang, website, dsb. ada di hak akses tetapi tidak termasuk paket Medium, jadi tidak tampil. Belum CONFIRMED (tidak diuji dengan mengganti variant).

## Menu tersembunyi web asli (dari `index.php/page`, 228 baris dibaca 2026-12-15)

Root/induk dengan Tampil=N (semua anaknya ikut tersembunyi):

- `accounting`: Daftar Akun, assets, master (general ledger, cost centre, kategori account/assets/rugi laba, master cashflow, master rugi laba), transaksi (Jurnal Umum, Kasir Penerimaan, kasir pembayaran, jurnal kas keluar), adjustment (Kasir, Memorial, penjualan adjustment), laporan (Neraca, rugi laba, Trial Balance, buku besar, cashflow, cover, laporan jurnal: penjualan, penerimaan, pembayaran, umum). Web kita: ADA (`/akunting/*`).
- `share truck`: dashboard share truck, charter (price trucking list, order masuk charter, trucking order), status (update status, status charter), piutang (invoice trucking, invoice masuk), vehicle rates. Web kita: ADA sebagian (`/share-truck/*`).
- `transaksi agent`: on site agent, print agent, manifests agent, history pemakaian deposit agent. Web kita: ADA (`/agent-awb`, `/agent-deposit`).
- `report agent`: transaction agent, report komisi agent. Web kita: ADA (`/agent-reports`).
- `warehouse`: sub warehouse, modul warehouse (customer warehouse, on site add warehouse, incoming goods, outgoing goods), master warehouse (uom, status warehouse), bin location (koridor, rak, tingkat). Web kita: TIDAK.
- `website settings`: master website (email, maps, social media), module website (About, berita, galeri, slider, Cabang, website identity). Web kita: TIDAK.
- `smu` (di operational): sewa gudang inbound/outbound. TIDAK.
- `Bg Stacks` (di operational): add bg stacks, print bg stacks. TIDAK.
- `cashier` (di finance): cash receipts journal, cash payments journal. Kemungkinan dicakup `/akunting`.
- `report resi`: stock resi, branch report. TIDAK.
- `reports branch`: tanpa anak terlihat.

Leaf dengan Tampil=N: airport, airways, ship, komoditi, merk kendaraan, type truck, global parameter, inventory resi, manage resi, monitoring drs, list awb, histori transaksi, top up saldo, agent (Kantor), tarif, complaint, pickup order, approval edit transaksi, tracking dhl, kedatangan, berangkat, transfer tunai approve, detail transactions, backup, rek koran, Produktifias Kurir, Rekap Pengantaran, report laut, report profit, report user cs, profit report, daily report cashier, invoices.

## Menu leaf web asli

| # | Menu asli | Resource kita | Status |
|---|---|---|---|
| 1 | Add Manifest | Manifest | ADA |
| 2 | sewa gudang outbound | - | TIDAK |
| 3 | Invoice | Invoice | ADA |
| 4 | website identity | - | TIDAK |
| 5 | on site | Booking? | MUNGKIN |
| 6 | cash receipts journal | Jurnal | MUNGKIN |
| 7 | email | - | TIDAK |
| 10 | dashboard share truck | Share Truck | MUNGKIN |
| 11 | pengiriman | Transaksi / AWB | MUNGKIN |
| 12 | customer warehouse | - | TIDAK |
| 13 | moda | Moda | ADA |
| 14 | add bg stacks | - | TIDAK |
| 15 | ticketing support | Ticketing | ADA |
| 16 | sub warehouse | - | TIDAK |
| 19 | cost centre | - | TIDAK |
| 21 | Harian Kurir | Laporan Pengantaran | MUNGKIN |
| 22 | vendors | Vendor | ADA |
| 24 | Kasir | Pembayaran | MUNGKIN |
| 25 | general ledger | Laporan keuangan | MUNGKIN |
| 26 | uom | - | TIDAK |
| 28 | koridor | - | TIDAK |
| 29 | vehicle type | Jenis Kendaraan | ADA |
| 30 | berangkat | Manifest | MUNGKIN |
| 31 | Detail Transaksi | Laporan Detail Transaksi | ADA |
| 32 | Perusahaan | Perusahaan | ADA |
| 33 | on site agent | - | TIDAK |
| 34 | City Courier | Kurir | MUNGKIN |
| 36 | AR Report | Laporan keuangan | MUNGKIN |
| 37 | customer | Customer | ADA |
| 38 | Kasir Penerimaan | Pembayaran | MUNGKIN |
| 40 | Daftar Akun | Akun dan kategori | ADA |
| 41 | invoice trucking | Invoice | MUNGKIN |
| 43 | update status | Scan AWB | MUNGKIN |
| 44 | marketing | Marketing | ADA |
| 45 | price trucking list | - | TIDAK |
| 46 | Provinsi | Provinsi | ADA |
| 47 | transaction agent | Transaksi / AWB | MUNGKIN |
| 48 | penjualan | Transaksi / AWB | MUNGKIN |
| 49 | list tutorial | - (sengaja dibuang) | TIDAK |
| 51 | stock resi | - | TIDAK |
| 52 | tarif | Tarif / Cek Ongkir | ADA |
| 53 | transfer tunai approve | - | TIDAK |
| 54 | AP Report | Laporan keuangan | MUNGKIN |
| 55 | services vendor | Layanan Vendor | ADA |
| 56 | jurnal kas keluar | Jurnal | MUNGKIN |
| 57 | Neraca | Laporan keuangan | ADA |
| 58 | status warehouse | - | TIDAK |
| 59 | rak | - | TIDAK |
| 60 | consignee | Penerima | ADA |
| 61 | kedatangan | Manifest | MUNGKIN |
| 62 | Memorial | Jurnal | MUNGKIN |
| 63 | Kantor Cabang | Kantor Cabang | ADA |
| 64 | report komisi agent | - | TIDAK |
| 67 | check transit | Manifest | MUNGKIN |
| 68 | sewa gudang inbound | - | TIDAK |
| 69 | print agent | - | TIDAK |
| 70 | debt payments | Pembayaran Hutang | ADA |
| 72 | on site inbound | - | TIDAK |
| 74 | invoice masuk | Invoice | MUNGKIN |
| 76 | service category | Kategori Layanan | ADA |
| 77 | status charter | Share Truck | MUNGKIN |
| 78 | order masuk charter | Share Truck | MUNGKIN |
| 79 | print city courier | - | TIDAK |
| 81 | penerimaan | Pembayaran | MUNGKIN |
| 82 | branch report | Laporan Manifes Cabang | MUNGKIN |
| 83 | Jurnal Umum | Jurnal | ADA |
| 84 | assets | - | TIDAK |
| 86 | report laut | - | TIDAK |
| 87 | invoices | Invoice | ADA |
| 88 | Produktifias Kurir | - | TIDAK |
| 89 | slider | - | TIDAK |
| 91 | cash payments journal | Jurnal | MUNGKIN |
| 92 | social media | - | TIDAK |
| 94 | on site add warehouse | - | TIDAK |
| 95 | services delivery | Layanan Pengantaran | ADA |
| 96 | pod return | POD Kembali | ADA |
| 97 | print bg stacks | - | TIDAK |
| 98 | approval ticketing | Ticketing | MUNGKIN |
| 99 | Rekap Transaksi | Laporan Detail Transaksi | MUNGKIN |
| 101 | driver | Driver | ADA |
| 104 | kabupaten | Kabupaten | ADA |
| 105 | shipment status | Status Pengiriman | ADA |
| 106 | revenue customer | - | TIDAK |
| 107 | check inbound | Manifest | MUNGKIN |
| 108 | inventory resi | - | TIDAK |
| 109 | ship | - | TIDAK |
| 113 | Manifest Outbound | Manifest | ADA |
| 115 | type truck | Jenis Kendaraan | MUNGKIN |
| 116 | pembayaran | Pembayaran | ADA |
| 118 | agent | Agen | ADA |
| 119 | buku besar | Laporan keuangan | MUNGKIN |
| 120 | kasir pembayaran | Pembayaran | MUNGKIN |
| 122 | berita | - | TIDAK |
| 123 | maps | - | TIDAK |
| 124 | hak akses menu | Hak Akses Menu | ADA |
| 126 | outgoing goods | - | TIDAK |
| 127 | content delivery | - | TIDAK |
| 129 | all status | Status Pengiriman | MUNGKIN |
| 131 | courier | Kurir | ADA |
| 132 | complaint | Ticketing | MUNGKIN |
| 134 | kecamatan | Kecamatan | ADA |
| 135 | history pemakaian deposit agent | Agen | MUNGKIN |
| 136 | pickup order | Booking | MUNGKIN |
| 137 | tingkat | - | TIDAK |
| 138 | penjualan adjustment | - | TIDAK |
| 139 | trucking order | Share Truck | MUNGKIN |
| 140 | profit report | Laporan keuangan | MUNGKIN |
| 141 | cek inbound agen | - | TIDAK |
| 142 | approval edit transaksi | Persetujuan Edit/Delete AWB | ADA |
| 144 | incoming goods | - | TIDAK |
| 145 | billing type | Tipe Pembayaran | ADA |
| 148 | print awb | Transaksi / AWB | ADA |
| 149 | POD Kembali | POD Kembali | ADA |
| 150 | manifests agent | Manifest | MUNGKIN |
| 152 | Kelurahan | Kelurahan | ADA |
| 153 | manage resi | - | TIDAK |
| 154 | monitoring drs | Delivery Sheet | MUNGKIN |
| 156 | About | - | TIDAK |
| 157 | rugi laba | Laporan keuangan | ADA |
| 160 | merk kendaraan | - | TIDAK |
| 163 | Rekap Manifest | Laporan Manifes Cabang | MUNGKIN |
| 164 | cek ongkir | Tarif / Cek Ongkir | ADA |
| 165 | top up saldo | - | TIDAK |
| 166 | umum | - | TIDAK |
| 168 | galeri | - | TIDAK |
| 169 | cashflow | Laporan keuangan | MUNGKIN |
| 171 | proses vendor | Proses Vendor | ADA |
| 172 | histori transaksi | - | TIDAK |
| 173 | print manifest | Manifest | ADA |
| 174 | vehicle rates | - | TIDAK |
| 175 | approval pod kembali | POD Kembali | MUNGKIN |
| 176 | Kode Pos | Kode Pos | ADA |
| 177 | Vehicles | Kendaraan | ADA |
| 178 | Trial Balance | Laporan keuangan | ADA |
| 179 | laporan detail kurir | Laporan Pengantaran | MUNGKIN |
| 180 | Pengantaran | Delivery Sheet | MUNGKIN |
| 181 | Cek Resi | Transaksi / AWB | MUNGKIN |
| 183 | approve modified awb | Persetujuan Edit/Delete AWB | ADA |
| 184 | airways | - | TIDAK |
| 185 | kategori rugi laba | Akun dan kategori | MUNGKIN |
| 186 | global parameter | - | TIDAK |
| 187 | master rugi laba | Akun dan kategori | MUNGKIN |
| 188 | void awb | Persetujuan Edit/Delete AWB | MUNGKIN |
| 189 | Rekap Pengantaran | Laporan Pengantaran | ADA |
| 190 | m.shipment status | Status Pengiriman | ADA |
| 191 | Cabang | Kantor Cabang | ADA |
| 192 | daily report cashier | - | TIDAK |
| 194 | history edit resi | Persetujuan Edit/Delete AWB | MUNGKIN |
| 197 | komoditi | Jenis Barang | MUNGKIN |
| 198 | termin | Termin | ADA |
| 199 | jenis trucking | Jenis Trucking | ADA |
| 200 | rek koran | Data Bank Perusahaan | MUNGKIN |
| 201 | airport | - | TIDAK |
| 202 | kategori account | Akun dan kategori | ADA |
| 203 | gross profit manifest | - | TIDAK |
| 205 | master cashflow | - | TIDAK |
| 206 | booking | Booking | ADA |
| 207 | backup | - | TIDAK |
| 209 | report user cs | - | TIDAK |
| 211 | cover | - | TIDAK |
| 212 | list awb | Transaksi / AWB | ADA |
| 213 | kategori assets | - | TIDAK |
| 214 | rekap gross profit | - | TIDAK |
| 215 | report customer pengiriman | - | TIDAK |
| 216 | Rekap Transaksi Harian | Ringkasan Operasional | MUNGKIN |
| 218 | inbound booking | Booking | MUNGKIN |
| 219 | history delete shipment status | - | TIDAK |
| 220 | manifest vendor | Proses Vendor | MUNGKIN |
| 221 | detail transactions | Laporan Detail Transaksi | ADA |
| 222 | awb pending | - | TIDAK |
| 223 | tracking dhl | - | TIDAK |
| 224 | awb termanifest | - | TIDAK |
| 225 | Rekap Customer Bulanan | - | TIDAK |
| 226 | rekap omset harian | - | TIDAK |
| 227 | detail transaksi inbound | - | TIDAK |
| 228 | report profit | Laporan keuangan | MUNGKIN |

## Resource kita tanpa menu web asli yang jelas

Grup User, Manajemen User, Tanda Tangan Invoice, Dompet Digital Perusahaan, Konfigurasi WhatsApp, NPWP Vendor, Biaya aktual, Periode akuntansi, Scan AWB, Administrator (`system_admin`).

Catatan: daftar terpilih ADMINISTRATOR tidak memuat menu "group user" / "user management". Belum dicek di "Semua Menu".
