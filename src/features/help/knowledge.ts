import { dataEntries } from "./knowledge-data";

/**
 * Single source of feature explanations for the in-app help chat.
 * Add or edit entries here; the chat searches titles, keywords and answers.
 * Plain text only (no personal data); `href` must be an implemented route.
 */
export type HelpEntry = {
  id: string;
  title: string;
  keywords: string[];
  answer: string;
  href?: string;
};

export const helpEntries: HelpEntry[] = [
  {
    id: "help-chat",
    title: "Bantuan fitur (chat)",
    keywords: ["bantuan", "chat", "asisten", "tanya ai"],
    answer:
      "Tombol headset di kanan bawah membuka Bantuan fitur. Bila admin server mengaktifkan AI, jawaban disusun AI sesuai hak akses grup Anda; bila AI tidak aktif atau gagal, jawaban diambil dari penjelasan bawaan. Pertanyaan dikirim ke penyedia AI, jadi jangan tulis data pribadi. Riwayat chat terhapus otomatis setelah 10 menit.",
  },
  {
    id: "dashboard",
    title: "Dashboard",
    keywords: [
      "dashboard",
      "beranda",
      "ringkasan",
      "kpi",
      "grafik",
      "quick action",
      "pending",
    ],
    answer:
      "Dashboard menampilkan ringkasan bulan berjalan: jumlah transaksi, manifest, lembar pengantaran, AWB Pending (AWB tanpa manifest aktif), invoice outstanding dan piutang, grafik jumlah AWB per hari, status kiriman dan aktivitas AWB terbaru. Ringkasan Eksekutif dan Rekomendasi disusun otomatis dari angka periode (berbasis aturan, bukan AI). Notifikasi Penting menautkan AWB Pending, Failed / Return, POD Outstanding, Invoice Outstanding dan Piutang. Pengguna dengan hak Laporan Transaksi juga melihat Analytics: total nominal (Grand Total AWB), pecahan CASH / KREDIT / COD / TRANSFER menurut Jenis Biaya, jumlah AWB, rata-rata per AWB, customer aktif, perbandingan dengan periode sebelumnya, Top 5 Customer dan POD Outstanding (AWB Delivered yang belum masuk POD Kembali) per cabang tujuan. Ubah periode dan cabang lalu klik Tampilkan laporan. Quick Action mengikuti urutan aplikasi lama (Booking, Entry AWB, Manifest, Transit, Inbound Manifest, Delivery Sheet, Shipment Status, Invoice, Invoice Paid, Tracking AWB, Report Detail Transaksi, Rekap Transaksi, Report AR) dan hanya menampilkan menu yang boleh Anda buka. Setiap pintasan punya ikon sesuai jenis halaman (misalnya truk untuk Delivery Sheet, kaca pembesar untuk Tracking/Cek Resi, grafik untuk laporan) dan tanda panah; seluruh kotak bisa diklik atau dipilih dengan Tab lalu Enter.",
    href: "/dashboard",
  },
  {
    id: "dashboard-tanpa-hak",
    title: "Dashboard untuk kurir dan grup tanpa hak Dashboard",
    keywords: [
      "dashboard kurir",
      "dashboard kosong",
      "tidak ada angka",
      "menu kurir",
      "menu tengah",
      "menu atas",
    ],
    answer:
      "Setiap user yang login selalu punya menu Dashboard. Grup yang punya hak Dashboard (lihat) melihat angka dan grafik cabang. Grup tanpa hak itu, misalnya Kurir atau Driver, melihat Dashboard berisi Quick Action: pintasan ke semua halaman yang boleh dibuka grupnya (sama dengan isi menu atas), tanpa angka. Setiap pintasan diberi ikon sesuai jenis halaman agar mudah dikenali. Atur menu memilih pintasan yang ditampilkan dan disimpan di browser. Menu atas hanya berisi menu sesuai hak akses dan barisnya diletakkan di tengah header, jadi menu yang tidak boleh dibuka tidak meninggalkan celah; daftar pilihan (dropdown) terbuka tepat di bawah menu yang diklik. Bila sebuah menu tidak ada, minta admin menambah hak di Sistem Setting > Hak Akses Menu.",
  },
  {
    id: "delete-confirmation",
    title: "Konfirmasi sebelum hapus",
    keywords: [
      "hapus",
      "konfirmasi",
      "batal",
      "void",
      "nonaktifkan",
      "salah hapus",
      "modal",
    ],
    answer:
      "Semua tindakan hapus, nonaktifkan, batal dan void selalu menampilkan jendela konfirmasi dulu; data baru diproses setelah Anda menekan tombol Ya. Tekan Batal atau Escape untuk membatalkan. Berlaku untuk master data, perusahaan/kantor, konfigurasi, customer/penerima, user, grup user, tarif, batal booking, pengajuan hapus AWB dan persetujuannya, serta void invoice/balik jurnal/pembayaran dan tutup periode. Hapus baris di form yang belum disimpan (misalnya baris invoice atau foto sebelum Simpan) tidak perlu konfirmasi.",
    href: "/dashboard",
  },
  {
    id: "shipment-status-list",
    title: "Status Pengantaran (Kelola Status Pengiriman)",
    keywords: [
      "status pengantaran",
      "shipment status",
      "status pengiriman",
      "sla",
      "lead time",
      "diterima oleh",
      "kelola status",
    ],
    answer:
      "Modul > Layanan Pelanggan > Status Pengantaran (juga Quick Action Shipment Status) menampilkan semua AWB dari/ke cabang Anda: AWB, tanggal, asal, tujuan, pengirim, layanan, status, penerima, diterima oleh, tanggal diterima, lead time (L.Time, hari) dan SLA. Cari dengan AWB, DO, nama pengirim atau penerima dan saring per status dan rentang tanggal AWB (awalnya 30 hari terakhir, maksimal 366 hari; nomor AWB lengkap tetap ditemukan walau di luar rentang); 50 baris per halaman. SLA berisi In Progress sampai kiriman diterima (Retur untuk AWB Returned), lalu On Time bila lead time (hari dari tanggal AWB sampai diterima) tidak melebihi Estimasi rute di Cek Ongkir (angka terbesar, misalnya 1-2 hari = 2 hari) atau Late bila melebihi; tanda - bila rute belum punya Estimasi. Isi kolom Estimasi di Cek Ongkir agar SLA terhitung. Tombol Ubah membuka detail AWB untuk mengubah status (hak Transaksi: ubah); bukti terima dari kurir masuk lewat Scan AWB. Data diterima diambil dari bukti terima Scan, import Excel atau lembar pengantaran (DRS). Import status (hak Transaksi: ubah): klik Template Import untuk mengunduh template berkolom AWB No. | Date | Received | Status | Remarks, isi Status 2 = ACCEPTED/DITERIMA (Received wajib, AWB menjadi Delivered), 1 = BACK TO OFFICE/RETUR (AWB menjadi Returned), atau kode lain yang aktif di M.Shipment Status (mis. 003-012, hanya menambah catatan tracking tanpa mengubah status AWB), Date = tanggal diterima (YYYY-MM-DD, tidak boleh masa depan). Klik Import, pilih file, Periksa file untuk melihat hasil per baris (AWB tidak ditemukan, kode status lain, duplikat, tanggal salah), lalu Proses baris valid; baris yang salah dilewati. Riwayat status mencatat alasan Import Status Excel. Tombol Export Excel mengunduh baris dengan pencarian, status dan rentang tanggal yang sama seperti di layar (maksimal 5000 AWB; persempit filter bila lebih).",
    href: "/customer-service/status-pengantaran",
  },
  {
    id: "pindah-manifest",
    title: "Pindah Manifest di Cek Transit / Inbound",
    keywords: ["pindah", "remanifest", "pindahkan awb"],
    answer:
      "Buka Manifest, tab Transit (atau Inbound), klik Scan pada manifest. Scan AWB yang akan dipindah; setelah ter-scan, AWB bisa dicentang di kolom Pilih. Di bagian Pindah Manifest pilih manifest tujuan (hanya manifest lain dengan cabang tujuan yang sama dan berstatus Draft, Loaded atau In Transit), lalu Submit. AWB keluar dari manifest asal (kolom Pindah Manifest menampilkan nomor manifest tujuan) dan masuk manifest tujuan; Tracking mencatat Paket dari manifest X berpindah ke manifest Y. Perlu hak Manifest: ubah.",
  },
  {
    id: "menu-ringkas",
    title: "Menu ringkas: tab di dalam halaman",
    keywords: [
      "menu",
      "tab",
      "inbound",
      "print",
      "approval",
      "kas terima",
      "cek transit",
      "persetujuan",
    ],
    answer:
      "Menu digabung per halaman; pilihan lama ada sebagai tab di bagian atas halaman. Contoh: AWB punya tab Outbound / Inbound (Print lewat centang AWB lalu Print terpilih); Booking: Outbound / Inbound; Manifest: Outbound / Transit / Inbound / Inbound Agen; Kurir Kota: DRS / Print DRS; COD: Cod List / Kas Terima; POD Kembali: daftar / Approval; Customer: Customer / Penerima; Laporan AWB: Tertunda / Termanifest; Laporan Agen: Transaksi / Komisi; History Delete Resi (Layanan Pelanggan) menampilkan AWB yang sudah dihapus: waktu hapus, penyetuju, pengaju dan alasan.",
  },
  {
    id: "input-rupiah-kode-unik",
    title: "Input harga (format rupiah) dan kode yang tidak boleh sama",
    keywords: [
      "rupiah",
      "format harga",
      "titik",
      "koma",
      "kode unik",
      "duplikat",
      "awb sudah dipakai",
      "hapus data",
    ],
    answer:
      "Kolom harga dan nominal (harga/kg, biaya, Grand Total, COD, asuransi, jumlah kasir, jurnal, invoice, tagihan vendor, deposit agen) otomatis memberi titik ribuan saat diketik, misalnya 1250000 tampil 1.250.000; gunakan koma untuk sen (1.250.000,50). Yang disimpan tetap angka asli tanpa titik. Kode dan nomor berikut tidak boleh sama dengan data yang sudah ada, termasuk data yang sudah dihapus: No. AWB (di semua cabang), No. Booking, Kode Agen, Kode Cabang, Kode Kantor, Kode Departemen, Kode Shipment Status, No. Polisi kendaraan, No. Invoice Share Truck, Kode Akun. Bila dipakai ulang, sistem menolak dengan pesan sudah digunakan. Menghapus data master hanya menandai terhapus: data lama (AWB, invoice, jurnal) tetap menampilkan nama lamanya, dan data yang masih dipakai data aktif (misalnya cabang dengan kantor/pengguna aktif, vendor dengan layanan aktif) tidak bisa dihapus.",
  },
  {
    id: "rekap-transaksi",
    title: "Rekap Transaksi (Excel dan jumlah data)",
    keywords: [
      "rekap transaksi",
      "rekap",
      "excel",
      "ekspor",
      "multiple sheet",
      "one sheet",
      "penagihan",
    ],
    answer:
      "Laporan > Laporan Cabang > Rekap Transaksi (juga Quick Action). Pilih Bulan, Tahun, Cabang asal dan Jenis Lembar lalu Ekspor Excel. Multiple Sheet = satu sheet per tanggal (nama sheet YYYY-MM-DD), One Sheet = semua tanggal dalam satu sheet plus TOTAL BULAN. Tiap tanggal berisi baris per Cabang Tujuan: Total AWB, Total Koli, Total Berat, Total Volume, CASH, TRF, KREDIT, COD (Grand Total AWB menurut jenis pembayaran; TRF juga mencakup Jenis Biaya bernama TRANSFER) dan Total Penagihan (CASH + TRF + KREDIT + COD), ditutup baris TOTAL. Tanggal yang AWB-nya semuanya di-void tetap punya sheet dengan total 0, seperti di aplikasi lama. Tombol Lihat jumlah data menampilkan jumlah AWB, Hari (= jumlah sheet di Multiple Sheet), Cabang tujuan dan AWB dihapus untuk pilihan itu tanpa mengunduh file; cukup hak lihat. Membuka halaman butuh hak Laporan Transaksi: lihat; mengunduh butuh hak ekspor.",
    href: "/branch-reports/rekap-transaksi",
  },
  {
    id: "rekap-transaksi-harian",
    title: "Rekap Transaksi Harian (cetak)",
    keywords: [
      "rekap transaksi harian",
      "rekap harian",
      "pendapatan harian",
      "tunai onhand",
      "tunai transfer",
      "tagih tujuan",
      "cetak rekap",
    ],
    answer:
      "Laporan > Laporan Cabang > Rekap Transaksi Harian. Pilih Tanggal dan Cabang asal lalu klik Cetak: tab baru membuka lembar PENDAPATAN siap cetak. Baris dikelompokkan per Kategori (Layanan) lalu Kiriman Via (Moda) dan CS (pembuat AWB), dengan Total Resi dan Grand Total AWB menurut jenis pembayaran: Tunai-Onhand = CASH, Tunai-Transfer = TRF, Kredit = KREDIT, Tagih Tujuan = COD (FOC tidak masuk kolom uang tetapi tetap dihitung di Total Resi). Tiap Kategori ditutup SUB TOTAL dan REKAP SUB TOTAL (jumlah keempat kolom uang), lalu GRAND TOTAL dan REKAP GRAND TOTAL. AWB yang di-void tidak dihitung. Bagian bawah berisi Di buat oleh (nama Anda), Di periksa oleh dan Mengetahui. Butuh hak Laporan Transaksi: lihat dan akses ke cabang yang dipilih.",
    href: "/branch-reports/rekap-transaksi-harian",
  },
  {
    id: "report-customer-excel",
    title: "Report Customer (Excel)",
    keywords: [
      "report customer",
      "detail transaction customer",
      "laporan customer",
      "billing type",
      "export customer",
    ],
    answer:
      "Laporan > Report Customer. Isi Periode Date (maksimal 31 hari), lalu bila perlu pilih Origin, Destination, Customer dan Billing Type (jenis pembayaran), klik Export Excel. File Detail_Transaction_Customer berisi satu baris per AWB dengan kelompok kolom Detail Resi (AWB, tanggal, DO, asal, tujuan, customer, layanan, moda), Pengirim, Penerima Barang, Barang & Biaya (isi barang, koli, berat, volume, terberat, harga/kg, biaya lain, packing, pickup, asuransi, discount, PPN, Grand Total), Jenis Tagihan (CASH, TRF, KREDIT, COD: Grand Total masuk ke kolom sesuai pembayaran AWB), COD dan Status Terakhir, ditutup baris TOTAL. Hanya AWB dari atau ke cabang Anda; AWB yang di-void tidak ikut. Maksimal 20.000 AWB per unduhan. Butuh hak Laporan Transaksi: ekspor.",
    href: "/report-customer",
  },
  {
    id: "cod-kas-terima",
    title: "Cod List, Kas Terima dan Report Cod",
    keywords: [
      "cod",
      "cod list",
      "kas terima",
      "terima kas",
      "report cod",
      "nilai cod",
      "setor cod",
    ],
    answer:
      "Modul > Layanan Pelanggan / Transaksi > Cod List: AWB dengan Nilai COD yang tujuannya cabang Anda dan uang COD-nya belum diserahkan ke kantor. Cari dengan AWB No. atau DO No. dan tanggal. Setelah AWB berstatus Delivered, isi Ket. Pembayaran (misalnya Tunai dari kurir) lalu klik Terima Kas: AWB pindah ke tab Kas Terima dengan User Pembayaran dan Tgl. Pembayaran; satu AWB hanya bisa diterima sekali. AWB yang belum Delivered menampilkan Menunggu Delivered. Laporan > Laporan Cabang > Report Cod: AWB COD per bulan dengan status pengiriman, penerima, Nilai COD dan status Kas Terima, tombol Ekspor mengunduh Excel. Melihat butuh hak Pembayaran: lihat; Terima Kas butuh Pembayaran: buat. Belum membuat jurnal akunting.",
    href: "/cod",
  },
  {
    id: "laporan-keuntungan",
    title: "Laporan Keuntungan (Rekap Laporan Laba)",
    keywords: [
      "laporan keuntungan",
      "laba",
      "rekap laba",
      "profit",
      "keuntungan vendor",
      "biaya vendor",
    ],
    answer:
      "Laporan > Laporan Keuangan > Laporan Keuntungan. Pilih Bulan, Tahun dan Penjual (vendor, atau Semua) lalu Cari; Ekspor Excel mengunduh data yang sama. Satu baris per tagihan vendor dari Pembayaran Hutang pada bulan Tanggal tagihan: Penjual, No. Faktur, Tanggal, Status, Biaya (jumlah Grand Total AWB yang ada di tagihan), Biaya Vendor (nilai tagihan) dan Laba (Biaya - Biaya Vendor), ditutup baris Total. Hanya tagihan cabang Anda. Butuh hak Pembayaran Hutang: lihat. Ini bukan laporan Rugi Laba akunting.",
    href: "/financial-reports/profit",
  },
  {
    id: "agen-deposit-komisi",
    title: "Transaksi Agent: On Site Agent, deposit dan komisi agen",
    keywords: [
      "agen",
      "agent",
      "on site agent",
      "print agent",
      "deposit agen",
      "saldo agen",
      "debit saldo",
      "komisi agen",
      "manifest agent",
      "transaksi agen",
    ],
    answer:
      "Modul > Transaksi Agent. On Site Agent menampilkan AWB yang dibuat untuk agen; Tambah AWB membuka Entry AWB dengan pilihan Agen (terlihat saldo dan komisi %). Saat AWB disimpan, saldo deposit agen dipotong Grand Total dikurangi komisi (komisi = komisi % agen x Grand Total, dibulatkan ke rupiah); bila saldo kurang AWB ditolak dengan pesan saldo tidak cukup. Void AWB (Persetujuan Edit/delete AWB) mengembalikan potongan; biaya AWB agen tidak bisa diedit (void lalu buat ulang). Print Agent: centang AWB lalu Print terpilih. History Deposit Agent: pilih agen untuk melihat Saldo Akhir dan riwayat (Saldo Sebelumnya, Jumlah, Komisi Agent, Saldo Akhir, Status, Keterangan, tanggal, pembuat); Debit Saldo (isi deposit) dua langkah: user dengan hak Agen: ubah mengajukan jumlah, nomor referensi dan foto bukti transfer; user keuangan lain (hak Jurnal: posting) memilih Putuskan, lalu Setujui (pilih akun Kas/Bank dan akun hutang deposit agen; saldo bertambah dan jurnal terposting) atau Tolak (wajib alasan). Yang mengajukan tidak bisa menyetujui sendiri. Manifest Agent membuka Cek Inbound Agen di Manifest. Laporan > Laporan Agen: Transaksi Agen (filter periode, Destination, Agent, Billing Type) dan Laporan Komisi Agen (Outbound, Inbound, Agent, Customer) dengan Export Excel.",
    href: "/agent-awb",
  },
  {
    id: "share-truck",
    title: "Share Truck (charter truk)",
    keywords: ["share truck", "charter", "sewa truk", "ready truck", "truk"],
    answer:
      "Menu Share Truck sedang dinonaktifkan sementara dan tidak tampil di menu. Fitur ini belum bisa dipakai; hubungi admin bila perlu diaktifkan kembali.",
  },
  {
    id: "awb-tertunda-termanifest",
    title: "AWB Tertunda dan AWB Termanifest",
    keywords: [
      "awb tertunda",
      "awb pending",
      "awb termanifest",
      "belum manifest",
    ],
    answer:
      "Laporan > Laporan Cabang punya dua menu terpisah seperti aplikasi lama: AWB Tertunda (AWB yang belum masuk manifest) dan AWB Termanifest (AWB yang sudah masuk manifest). Keduanya halaman laporan AWB yang sama dengan tampilan berbeda; butuh hak Laporan Transaksi: lihat.",
    href: "/branch-reports/awb?view=pending",
  },
  {
    id: "report-ar-aging",
    title: "Report AR (Rekap Aging Pelanggan, Belum Lunas)",
    keywords: [
      "report ar",
      "aging",
      "umur piutang",
      "piutang",
      "belum lunas",
      "rekap aging",
      "usia faktur",
    ],
    answer:
      "Quick Action Report AR atau Laporan > Laporan Keuangan > Laporan AR (/financial-reports/aging). Pilih Bulan, Tahun dan Pelanggan (atau Semua) lalu Menampilkan untuk melihat tabel, atau Ekspor Excel. Isinya invoice terbit pada bulan itu yang belum lunas: tanggal faktur, No. KWT/INV, nama perusahaan, jumlah tagihan, KETENTUAN (Termin pelanggan dari master Termin, misalnya 21 Hari; bila pelanggan tidak punya termin dipakai jatuh tempo - tanggal invoice), USIA FAKTUR (hari sejak tanggal invoice) dan sisa tagihan pada kolom 0 s/d 21 hari, > 21 = 30 hari atau > 30 hari; HASIL AKHIR berisi total tiap kolom dan persentasenya terhadap total Jumlah Tagihan (NAN% bila tidak ada tagihan, seperti di aplikasi lama). Tanggal dan nama penerima faktur diambil dari Serah Terima Faktur di detail invoice ('-' bila belum dicatat). Aturan umur dan isi kolom menunggu konfirmasi bagian keuangan. Laporan umur piutang per customer (lewat jatuh tempo) tetap ada di Laporan Keuangan.",
    href: "/financial-reports/aging",
  },
  {
    id: "report-ap-aging",
    title: "Laporan AP (Rekap Aging Pemasok)",
    keywords: [
      "laporan ap",
      "aging pemasok",
      "hutang",
      "umur hutang",
      "rekap aging pemasok",
      "vendor",
      "agen",
    ],
    answer:
      "Laporan > Laporan Keuangan > Laporan AP (/financial-reports/ap-aging). Pilih Bulan, Tahun dan Pemasok lalu Menampilkan atau Ekspor Excel. Isinya tagihan vendor/agen dari Proses Vendor yang belum lunas dan bertanggal faktur di bulan itu: nama perusahaan, No. KWT/INV, tanggal faktur, ATAS (Vendor/Agen/Lainnya), batas waktu (tanggal terima atau faktur + termin), jumlah tagihan, kolom umur 0-30, 31-60, 61-90 dan > 90 hari sejak tanggal faktur, serta keterangan Lewat batas waktu. HASIL AKHIR berisi total dan persentase terhadap total tagihan. Tagihan yang sudah ditutup di Pembayaran Hutang (Lunas) tidak tampil. Butuh hak Pembayaran Hutang: lihat.",
    href: "/financial-reports/ap-aging",
  },
  {
    id: "perkiraan-structure",
    title: "Perkiraan: induk, rugi laba, cabang dan saldo awal",
    keywords: [
      "perkiraan",
      "akun",
      "induk",
      "ledger",
      "opening balance",
      "saldo awal",
      "kategori rugi laba",
      "cost centre",
      "inisial",
      "tampil",
    ],
    answer:
      "Akunting > Data Akun (juga Master Data > Perkiraan). Tiap akun (Perkiraan) punya Kode Rekening, Nama, Inisial, Induk, Klasifikasi, Kategori akun, Tampil (Show/Hide), Kategori Rugi Laba (khusus akun pendapatan/beban) dan Cabang (kosong = Nasional). Akun tanpa induk berfungsi sebagai Ledger/grup, akun yang punya induk adalah Child; induk tidak boleh melingkar. Posisi (Neraca atau Rugi Laba) dan tanda +/- di Rugi Laba otomatis dari klasifikasi, jadi tidak perlu diisi. Tabel menampilkan Saldo dari jurnal terposting di sisi saldo normal. Kategori Rugi Laba dikelola di bagian Kategori Rugi Laba (kode dan nama). Opening Balance (saldo awal): pilih akun, akun lawan ekuitas (mis. Laba Ditahan), cabang, tanggal dan jumlah; sistem membuat jurnal saldo awal yang langsung terposting (butuh hak Jurnal: posting dan periode belum ditutup). Satu saldo awal per akun per cabang; untuk mengubah, balik jurnal saldo awal di menu Jurnal lalu isi ulang. Di Akun & kategori: Export Excel mengunduh semua perkiraan; Template Import mengunduh kolom Kode Akun, Nama Akun, Inisial, Jenis, Kode Kategori Akun, Kode Induk, Kode Kategori Rugi Laba, Kode Cabang, Kas/Bank, Tampil, Aktif (Y/N). Import Data membuat akun baru atau memperbarui akun dengan Kode Akun yang sama, memakai aturan yang sama dengan form (induk tidak boleh melingkar, Kategori Rugi Laba hanya pendapatan/beban, Kas/Bank hanya aset). Induk harus ada di baris sebelumnya atau sudah tersimpan. Satu baris salah membatalkan seluruh file dan pesan menyebut nomor barisnya. Perlu hak kelola Akun & kategori.",
    href: "/akunting/data-akun",
  },
  {
    id: "hitung-rugi-laba",
    title: "Hitung Rugi Laba",
    keywords: [
      "rugi laba",
      "laba rugi",
      "hitung rugi laba",
      "profit loss",
      "cost centre",
      "current year",
    ],
    answer:
      "Akunting > Hitung Rugi Laba (/akunting/rugi-laba). Pilih Bulan, Tahun dan Cost Centre (NASIONAL = semua cabang yang boleh Anda lihat, atau satu cabang) lalu Search. Hasilnya dari jurnal terposting akun pendapatan dan beban, dikelompokkan per Kategori Rugi Laba: KODE AKUN, INDUK, HASIL bulan itu, % terhadap pendapatan bulan itu (nan % bila belum ada pendapatan) dan Current Year (Januari sampai bulan terpilih), dengan TOTAL per kategori dan LABA (RUGI) BERSIH. Pendapatan bernilai plus, beban minus. Akun tanpa kategori masuk Tanpa Kategori Rugi Laba. Butuh hak Laporan keuangan: lihat. Setelah Search, tombol Export mengunduh tabel yang sama (Excel) untuk bulan, tahun dan Cost Centre terpilih.",
    href: "/akunting/rugi-laba",
  },
  {
    id: "scan-koli-transit-inbound",
    title: "Scan koli Transit / Inbound (User Transit, Transit Date, Acc. In)",
    keywords: [
      "scan transit",
      "scan inbound",
      "cek transit",
      "cek inbound",
      "user transit",
      "transit date",
      "acc in",
      "sisa koli",
      "scan koli",
    ],
    answer:
      "Modul > Operasional > Manifest, tab Transit (Cek Transit) atau Inbound (Cek Inbound), klik Scan pada manifest. Ketik atau scan No. AWB/Koli lalu Enter (scanner genggam atau kamera HP juga bisa): label koli AWB-n mencatat koli itu, nomor AWB saja mencatat koli berikutnya; satu koli hanya bisa di-scan sekali. Tabel menampilkan Biaya Kirim, Berat Terbesar, Total Koli, Scan Koli dan Sisa Koli per AWB serta GRAND TOTAL. Scan Transit hanya untuk cabang yang namanya ada di Transit1-5 manifest (Transit Ke- menunjukkan urutannya), Scan Inbound hanya untuk cabang tujuan; manifest Draft belum bisa di-scan (ubah status ke Loaded dulu lewat tombol status di halaman detail manifest: Muat, Berangkat, Tiba, Tutup); butuh hak Manifest: ubah. Scan transit pertama mengisi kolom User Transit dan Transit Date di Cek Transit; scan inbound pertama sebuah AWB mengisi Acc. In di Status Pengantaran; semua scan tampil di Tracking Details. Pindah Manifest belum tersedia sampai aturan D-08 (AWB pindah manifest) diputuskan.",
    href: "/manifest?type=Transit",
  },
  {
    id: "booking",
    title: "Booking",
    keywords: [
      "booking",
      "pesan",
      "pickup",
      "jemput",
      "tambah booking",
      "nomor booking",
      "barcode booking",
      "print booking",
      "slip",
      "gudang",
      "receive at warehouse",
      "asal pickup",
      "awb kembali",
    ],
    answer:
      "Modul > Layanan Pelanggan > Booking. Booking adalah pesanan jemput (pickup) yang berdiri sendiri, tidak tertaut ke AWB. Klik Tambah Booking: form-nya sama seperti di aplikasi lama, urutan dan isinya sama. Kiri: AWB No. dan Tanggal, Pricing Type (Harga/Kg, Harga/Koli, Trucking), Pickup By (kurir), Asal Pickup (pilih kecamatan, bisa diketik untuk mencari), Asal, Tujuan, Customer, Marketing, Nama, Alamat dan No. Telp pengirim, DO / Reff, Layanan, DOC / PAC, Via Moda, Pembayaran, Isi Barang, Keterangan, lalu Koli, Use Dimensi, Volume, Berat (Kg) dan Terberat (Kg). Kanan: Penerima (pilih penerima yang pernah dikirimi, atau centang kotak di sebelahnya untuk mengisi penerima baru), Nama, Alamat Penerima, No. Telp, AWB Kembali? (Y/N), Harga Kg I, Min KG dan LT (Hari) dari tarif rute, Harga/Kg dan Asuransi (N/Y), Biaya Lain, Biaya Packing, Biaya Pickup, Total Biaya, Discount(%), PPN(%) (centang untuk 11%), Grand Total dan Ganti Harga. Asal langsung terisi cabang Anda dan AWB No. booking langsung berisi nomor otomatis (B- + kode cabang + tahun bulan + nomor urut) yang terkunci; tekan Manual AWB untuk mengosongkan kolom dan mengetik nomor sendiri (tidak boleh dobel di cabang yang sama). Yang wajib diisi: Asal, Tujuan, Nama, Alamat dan No. Telp Pengirim (untuk penjemputan) serta Koli minimal 1; berat dan data penerima boleh menyusul. Harga dihitung ulang oleh server seperti Entry AWB: Harga/Kg x Terberat (minimal Min KG), Harga/Koli x Koli, atau satu harga Trucking, ditambah Biaya Lain, Packing dan Pickup, dikurangi Discount, ditambah PPN. Ganti Harga = isi Grand Total manual. Use Dimensi menghitung Volume per koli (P x L x T dibagi pembagi Via Moda), Berat dan Biaya Packing, sama seperti di Entry AWB. Memilih Pickup By di form langsung menugaskan booking ke kurir itu (kurir harus dari cabang Asal). Marketing harus dari cabang Anda. Status awal WAITING TO PICKUP. Daftar Booking memakai kolom yang sama dengan aplikasi lama (Action, Pickup, Disapprove, Booking No., Tanggal, Asal, Tujuan, Pengirim, Penerima, Koli, Kilo, Volume, Goods Value, Persentase(%), Fee COD, Tarif(Rp.), Dibuat Oleh, Status); cari lewat Select Searching: Booking No. atau Periode Date, lalu Search; Refresh mengosongkan pencarian. Admin cabang dengan hak Booking: Setujui menekan ✔ di kolom Pickup untuk menugaskan kurir dari cabang booking, atau ✖ di kolom Disapprove untuk membatalkan (wajib alasan, status CANCEL PICKUP). Kurir membuka Scan AWB, memilih mode Booking (jemput), scan barcode slip booking lalu Konfirmasi Jemput: status menjadi PROGRESS PICKUP. Setelah itu kurir mencatat hasil di kartu booking yang sama (scan lagi nomor booking): Barang Terambil (SUCCESS PICKUP) atau Miss Pickup (MISS PICKUP, catatan wajib minimal 3 karakter, misalnya toko tutup). Hanya kurir yang menjemput atau admin dengan hak Booking: Setujui yang bisa mencatat hasil. Booking MISS PICKUP bisa ✔ ditugaskan ulang (kembali WAITING TO PICKUP) atau ✖ dibatalkan. Hasil ini dihitung di Harian Kurir. Saat barang sampai di kantor, admin dengan hak Booking: Setujui menekan Gudang (kolom Pickup) di baris booking WAITING TO PICKUP (pengirim mengantar sendiri) atau SUCCESS PICKUP (dibawa kurir) lalu Ya, terima di gudang: status menjadi RECEIVE AT WAREHOUSE dengan waktu dan penerimanya; booking yang sudah diterima atau dibatalkan tidak bisa diterima lagi. Asal Pickup dan AWB Kembali (Y/N) tercetak di slip booking. Booking cabang lain ditolak dengan pesan No. Booking tidak sesuai dengan cabang asal kurir; booking yang belum ditugaskan kurir belum bisa dijemput. AWB dibuat terpisah oleh admin setelah barang tiba. Print atau Print terpilih (barcode) mencetak slip booking dengan barcode dan QR. Tab Inbound Booking menampilkan booking yang Tujuannya cabang Anda.",

    href: "/bookings",
  },
  {
    id: "awb-entry",
    title: "Entry AWB (Transaksi)",
    keywords: [
      "awb",
      "resi",
      "entry",
      "transaksi",
      "tambah awb",
      "input",
      "on site",
      "outbound",
      "kirim",
    ],
    answer:
      "Modul > Layanan Pelanggan > Transaksi > On Site Outbound, lalu Tambah AWB. Asal langsung terisi cabang Anda dan kolom AWB No. langsung berisi nomor otomatis (kode cabang asal + tahun bulan + nomor urut, contoh JKT261100001); nomor dikunci saat disimpan sehingga tidak bentrok dengan pengguna lain. Untuk nomor sendiri tekan Manual AWB: kolom dikosongkan dan bisa diketik (tidak boleh dobel di cabang asal); Nomor Otomatis mengembalikannya. DO / Reff boleh berisi beberapa nomor DO (maks. 255 karakter). Kolom wajib (bertanda *): Asal, Tujuan, Nama Pengirim, Nama, Alamat dan No. Telp Penerima, Layanan, Pembayaran, Koli (minimal 1) dan Berat (Kg); bila ada yang kosong muncul pesan Wajib diisi beserta daftar kolomnya. Pilih Pricing Type (Harga/Kg, Harga/Koli, Trucking), Pickup By, Asal, Tujuan, Customer, Marketing, data pengirim dan penerima (pilih Penerima untuk mengisi otomatis), Layanan, DOC/PAC, Via Moda, Pembayaran, koli, volume dan berat. Harga/Kg dan Min KG terisi dari tarif Cek Ongkir bila ada. Grand Total = harga x Terberat (minimal Min KG) / koli / tarif tetap + biaya lain, packing, pickup - discount + PPN, dihitung ulang oleh server. Ganti Harga = isi Grand Total manual. Kirim ulang form yang sama tidak membuat AWB ganda. Tombol Dimensi (di samping Koli) membuka tabel per koli: isi Panjang, Lebar, Tinggi (cm), Berat, centang Packing dan Biaya Packing; Volume = P x L x T dibagi pembagi Via Moda dari Master Moda (DARAT 4000, UDARA 6000, LAUT 1.000.000); Berat diambil per koli = nilai terbesar antara volume dan berat koli itu, dan Terberat = jumlah Berat diambil semua koli (seperti aplikasi lama). Copy menyalin ukuran ke koli berikutnya, Copy All menyalin koli 1 ke semua koli. Berikutnya mengisi Volume, Berat, Terberat dan Biaya Packing form (pilih Via Moda dulu); mengubah Koli/Berat/Volume secara manual membuang Terberat dari Dimensi. Asal hanya bisa cabang Anda, sedangkan Tujuan boleh cabang mana pun yang aktif (seperti aplikasi lama); cabang tujuan lalu melihat AWB itu di On Site Inbound. Import AWB dari Excel memakai aturan yang sama. Tab On Site Inbound menampilkan AWB yang menuju cabang Anda.",
    href: "/transactions/new",
  },
  {
    id: "awb-approval",
    title: "Persetujuan Edit/delete AWB",
    keywords: [
      "edit awb",
      "hapus awb",
      "delete awb",
      "persetujuan",
      "approval awb",
      "ubah awb",
      "modified",
    ],
    answer:
      "Buka detail AWB, pilih Ajukan Edit atau Ajukan Hapus dan isi alasan. Penyetuju membuka Modul > Layanan Pelanggan > Transaksi > Persetujuan Edit/delete AWB lalu klik Setujui atau Tolak (pengaju tidak boleh menyetujui sendiri, kecuali admin). Hapus yang disetujui langsung menghapus AWB, kecuali AWB masih ada di manifest, lembar pengantaran, invoice, jurnal, POD Kembali atau hutang. Edit yang disetujui membuka form edit sekali di detail AWB; koli, berat, volume dan biaya tidak bisa diubah bila AWB sudah diinvoice atau dijurnal. Riwayatnya tampil di Histori Edit Resi dan History Delete Resi.",
    href: "/transactions/approvals",
  },
  {
    id: "cek-ongkir",
    title: "Cek Ongkir dan tarif",
    keywords: [
      "ongkir",
      "tarif",
      "harga",
      "cek ongkir",
      "biaya kirim",
      "estimasi",
    ],
    answer:
      "Modul > Layanan Pelanggan > Cek Ongkir. Pilih Dari, Ke dan isi berat, lalu Cek. Tarif = Tarif per Kg x berat (minimal Berat Min.). Pengguna dengan hak kelola tarif bisa menambah atau menghapus tarif di bagian Kelola Tarif. Tarif ini juga mengisi otomatis Harga/Kg dan Min KG saat Tambah AWB.",
    href: "/customer-service/cek-ongkir",
  },
  {
    id: "inbound-booking",
    title: "Inbound Booking",
    keywords: ["inbound booking", "booking masuk", "booking tujuan"],
    answer:
      "Modul > Layanan Pelanggan > Inbound Booking (tab di halaman Booking) menampilkan booking yang menuju cabang Anda: tujuan booking sama dengan nama cabang Anda.",
    href: "/bookings?tab=inbound",
  },
  {
    id: "inbound-agen",
    title: "Cek Inbound Agen",
    keywords: ["inbound agen", "agen", "manifest agen", "vendor"],
    answer:
      "Modul > Operasional > Manifest > Cek Inbound Agen (tab di halaman Manifest) menampilkan manifest yang diteruskan ke agen/vendor. Pilih Tujuan untuk menyaring per kota cabang.",
    href: "/manifest?view=agent",
  },
  {
    id: "pod-return",
    title: "POD Kembali dan Approval Pod Kembali",
    keywords: [
      "pod kembali",
      "pod",
      "bukti terima",
      "approval pod",
      "stt kembali",
    ],
    answer:
      "Modul > Operasional > POD Kembali: klik Tambah POD Kembali, pilih tanggal, cabang asal, Tujuan POD, driver, keterangan dan tempel nomor AWB berstatus Delivered. Nomor dokumen dibuat otomatis (POD-YYYYMMDD-urut). Cabang tujuan menyetujui atau menolak di tab Approval Pod Kembali. Satu AWB hanya boleh ada di satu dokumen yang tidak ditolak.",
    href: "/pod-returns",
  },
  {
    id: "debt-payment",
    title: "Pembayaran Hutang",
    keywords: [
      "hutang",
      "pembayaran hutang",
      "invoice vendor",
      "ap",
      "tagihan vendor",
    ],
    answer:
      "Modul > Keuangan > Hutang Dagang > Pembayaran Hutang. Klik Tambah Pembayaran Hutang, pilih Kategori dan Vendor, tanggal, nomor invoice (kosongkan untuk otomatis), tanggal diterima, term, nominal dan AWB terkait. Tgl. Pengingat = tanggal diterima (atau dibuat) + term. Klik Tandai Lunas saat sudah dibayar. Belum membuat jurnal akuntansi.",
    href: "/finance/debt-payments",
  },
  {
    id: "scan-awb",
    title: "Scan AWB (Scan & Konfirmasi)",
    keywords: [
      "scan",
      "scanner",
      "kamera",
      "barcode",
      "update status",
      "diterima",
      "retur",
      "tanda tangan",
      "progi",
      "kurir",
    ],
    answer:
      'Fitur ini tersembunyi sampai admin server mengisi FEATURE_AWB_SCAN="true" dan grup Anda diberi hak Scan AWB (Pakai) di Hak Akses Menu. Bila aktif, tombol Scan AWB muncul di daftar AWB. Pilih yang di-scan: AWB / Resi atau Booking (jemput). Mode Booking menampilkan data booking dan tombol Konfirmasi Jemput (lihat penjelasan Booking). Untuk AWB: scan barcode/QR resi dengan scanner genggam, kamera HP (Chrome Android) atau ketik nomor lalu Enter. Muncul data Pengirim, Penerima, Tracking details dan foto/tanda tangan terakhir. Klik Update Status: pilih DITERIMA (nama penerima wajib) atau RETUR, isi keterangan, foto 1–5 dan tanda tangan (opsional, digores di kotak putih). DITERIMA mengubah AWB menjadi Delivered; RETUR mengubah AWB menjadi Returned. AWB Returned bisa dikirim ulang: ubah ke In Transit atau langsung scan DITERIMA (riwayat mencatat Returned → In Transit → Delivered). Hasilnya ikut tercatat di DRS dan detail AWB. Hanya AWB cabang Anda yang bisa di-scan.',
    href: "/transactions",
  },
  {
    id: "barcode",
    title: "Barcode dan QR (AWB, booking, manifest, DRS)",
    keywords: [
      "barcode",
      "qr",
      "label",
      "cetak",
      "print",
      "koli label",
      "scan",
    ],
    answer:
      "Resi AWB, slip booking, manifest dan DRS dicetak dengan barcode Code 128 dan QR berisi nomornya, sehingga bisa dibaca scanner genggam, kamera HP atau aplikasi kurir. Cetak AWB dari daftar Transaksi (centang lalu Print terpilih; tiap AWB dicetak 3 rangkap SHIPPER/OPERATIONAL/BILLING dalam satu lembar A4), slip booking dari daftar Booking, manifest dan DRS dari daftar/detail manifest. Label per koli: centang AWB di daftar Transaksi lalu Print label koli, atau Print label koli di detail AWB. Setiap koli mendapat label sendiri bernomor AWB-1, AWB-2, … (Koli n dari N) dengan barcode dan QR; scan label koli di Scan AWB membuka AWB induknya.",
    href: "/transactions",
  },
  {
    id: "relations",
    title: "Alur dan relasi antar fitur",
    keywords: [
      "alur",
      "relasi",
      "hubungan",
      "proses",
      "urutan",
      "flow",
      "cara kerja",
    ],
    answer:
      "Alur utama: Booking (pesanan jemput: WAITING TO PICKUP → kurir ditugaskan → scan jemput PROGRESS PICKUP → SUCCESS PICKUP → Gudang: RECEIVE AT WAREHOUSE, atau CANCEL PICKUP; berdiri sendiri) → AWB/Transaksi (dibuat admin di kantor, terpisah dari booking; label per koli AWB-n; harga dari tarif Cek Ongkir) → Manifest (AWB dimuat ke kendaraan/vendor) → DRS/Lembar Pengantaran (dari detail manifest, atau DRS Kurir Kota tanpa manifest) → Hasil antar dan Bukti Terima (DRS, detail AWB atau Scan AWB) → POD Kembali (bukti dikirim balik ke cabang asal, disetujui cabang tujuan) → Invoice dan pembayaran customer. Pendukung: Proses Vendor untuk AWB yang diteruskan ke vendor, Persetujuan Edit/delete AWB untuk mengubah atau menghapus AWB, Pembayaran Hutang untuk invoice vendor/agen, laporan cabang/kurir/keuangan membaca data dari alur ini. Hak akses per grup menentukan menu dan cabang yang bisa dibuka. Menu inti alur harian ini diberi kotak kecil berisi nomor langkah di sisi kanan item menu: 1 Booking, 2 AWB, 3 Manifest, 4 Kurir Kota & Print DRS, 5 Status Pengantaran, 6 POD Kembali & Approval, 7 COD, 8 Invoice.",
  },
  {
    id: "access",
    title: "Hak akses, Akses ditolak dan notifikasi",
    keywords: [
      "akses",
      "hak akses",
      "ditolak",
      "izin",
      "permission",
      "role",
      "grup",
      "notifikasi",
      "lonceng",
    ],
    answer:
      "Menu dan halaman mengikuti hak grup di Sistem Setting > Hak Akses Menu (kolom Lihat, Tambah, Ubah, Hapus, Setujui, Ajukan, Ekspor, Pakai, dll). Bila hak kurang, halaman menampilkan Akses ditolak beserta hak yang dibutuhkan; data cabang lain tampil sebagai Data tidak ditemukan. Lonceng di kanan atas menunjukkan jumlah Persetujuan Edit/delete AWB dan POD Kembali yang menunggu keputusan Anda (diperbarui saat pindah halaman, paling sering tiap 15 detik, dan setiap menit).",
    href: "/hak-akses-menu",
  },
  {
    id: "menu-page",
    title: "Page: atur menu yang tampil (Tampil Y/N)",
    keywords: [
      "page",
      "tampil",
      "sembunyikan menu",
      "menu hilang",
      "daftar menu",
      "akunting tidak ada",
      "cod tidak ada",
      "agen tidak ada",
    ],
    answer:
      "Sistem Setting > Page mengatur menu yang tampil di sidebar untuk semua user, seperti kolom Tampil di web asli. Hanya administrator yang bisa mengubah. Menu induk yang disembunyikan ikut menyembunyikan anaknya. Menyembunyikan menu tidak mencabut akses: halaman tetap dibatasi Hak Akses Menu. Bawaan disembunyikan (karena di web asli tidak tampil): Akunting, Transaksi Agent, Laporan Agen, COD, Report Cod, Laporan Keuntungan, Umur Piutang per Customer, Kantor > Kantor, Kantor > Agen. Tekan Tampilkan untuk memunculkannya lagi. Deposit Agen: sembunyikan Modul / Transaksi Agent (seluruh menu agen) atau hanya History Deposit Agent; keduanya bawaan sudah tersembunyi. Agar halamannya juga tidak bisa dibuka lewat alamat, cabut hak Agen di Hak Akses Menu.",
    href: "/daftar-menu",
  },
  {
    id: "awb-detail",
    title: "Detail AWB dan barcode",
    keywords: [
      "detail",
      "barcode",
      "cetak",
      "scan",
      "awb detail",
      "riwayat status",
      "bukti terima",
      "tanda tangan",
      "foto penerima",
      "resi",
    ],
    answer:
      "Buka AWB dari daftar Transaksi. Halaman detail menampilkan barcode Code 128 nomor AWB, semua data pengiriman dan harga (format Rupiah), bagian Bukti Terima (POD) berisi hasil antar, nama penerima, keterangan, foto penerima 1–5 dan tanda tangan (dari DRS atau Scan AWB), panel Edit/Hapus AWB (lewat persetujuan) beserta riwayat sebelum → sesudah, dan riwayat status. Print AWB membuka resi di tab baru: satu lembar A4 per AWB berisi 3 rangkap (SHIPPER, OPERATIONAL, BILLING) seperti aplikasi lama, masing-masing dengan kop dan logo perusahaan, barcode dan QR, pengirim, penerima, Origin, Destination, No. Reff, Weight, Volume, Payment, Service, rincian harga, isi kiriman, instruksi khusus, kolom tanda tangan dan nama pembuat AWB. Di atas resi pilih Tipe print: Harga (nilai harga dicetak) atau Non Harga (kotak harga tetap ada tetapi kosong). Harga tidak pernah dicetak bila master Perusahaan tidak mengizinkannya.",

    href: "/transactions",
  },
  {
    id: "awb-status",
    title: "Ubah status AWB",
    keywords: [
      "status",
      "ubah status",
      "in transit",
      "delivered",
      "cancelled",
      "batal",
    ],
    answer:
      "Di detail AWB, bagian Ubah Status (hanya tampil untuk grup yang punya hak Transaksi: ubah). Urutan yang diizinkan: Open → In Transit → Delivered, atau Open/In Transit → Cancelled. Setiap perubahan tercatat (siapa, kapan, alasan) dan tampil di tracking. Kurir mencatat hasil antar lewat DRS di detail manifest atau lewat Scan AWB (bila diaktifkan); DITERIMA lewat scan otomatis mengubah AWB menjadi Delivered.",

    href: "/transactions",
  },
  {
    id: "tracking",
    title: "Tracking AWB",
    keywords: ["tracking", "lacak", "cek resi", "cari awb", "lookup"],
    answer:
      "Gunakan Tracking AWB (Quick Action di Dashboard atau Cek Resi). Cari dengan No. AWB (label koli AWB-n juga bisa) atau No. DO; bila ada beberapa hasil, pilih salah satu. Hasilnya seperti di aplikasi lama: AWB, DO, pengirim/penerima dan alamatnya, asal/tujuan, layanan, moda, koli, kilo, No. Manifest, Driver (kurir manifest dan nopol), No. DRS, No. Invoice, tanggal diterima, diterima oleh, lead time (hari dari tanggal AWB sampai diterima), catatan AWB, Foto dan Foto II bukti terima, serta Tracking Details (input, masuk manifest, perubahan status, DITERIMA/RETUR). Hanya AWB dari/ke cabang Anda yang tampil.",

    href: "/transactions/lookup",
  },
  {
    id: "manifest",
    title: "Manifest",
    keywords: [
      "manifest",
      "manifes",
      "muat",
      "kendaraan",
      "vendor",
      "kurir",
      "tambah manifest",
    ],
    answer:
      "Modul > Operasional > Manifest. Tambah Manifest: isi nomor, tanggal, jenis, cabang pemilik, asal, tujuan, kendaraan, kurir dan vendor. Manifest dibuat berstatus Draft. Di detail manifest, ketik nomor AWB lalu Tambahkan. Satu AWB hanya boleh di satu manifest aktif; total koli/berat/volume dihitung otomatis. Tab Transit (Cek Transit) menampilkan kolom Transit1 sampai Transit5, tab Inbound (Cek Inbound) satu kolom Transit berisi rute transit; kolom Kendaraan dan Driver (kurir manifest) tampil di semua tab. Daftar Manifest juga punya kolom Tot. Biaya (Rp., jumlah Grand Total AWB aktif; Tidak tersedia bila ada AWB tanpa biaya) dan Keberangkatan (tanggal manifest pertama kali In Transit), seperti Print Manifest di aplikasi lama.",
    href: "/manifest",
  },
  {
    id: "drs",
    title: "Lembar Pengantaran (DRS) dan hasil antar",
    keywords: [
      "drs",
      "lembar pengantaran",
      "delivery sheet",
      "pengantaran",
      "antar",
      "hasil antar",
      "terkirim",
      "gagal",
      "retur",
      "pod",
      "foto",
      "bukti terima",
    ],
    answer:
      "Di detail manifest, bagian Lembar Pengantaran: klik Buat DRS (satu DRS per manifest). Lalu di tabel AWB pilih hasil antar (Terkirim, Gagal, Retur) dan nama penerima, klik Simpan. Foto bukti terima (opsional) diunggah di detail AWB, bagian Bukti Terima (POD): pilih foto atau buka kamera, foto dikompres ke WebP lalu disimpan di Cloudinary; foto yang sudah ada tidak bisa diganti. Konfirmasi DITERIMA/RETUR lewat Scan AWB otomatis mengisi hasil antar di DRS yang sama. Cetak manifest/DRS memuat barcode dan QR. Terkirim mengubah status AWB menjadi Delivered; Terkirim dan Retur bersifat final. Tambah DRS di Kurir Kota seperti aplikasi lama: DRS No., Tanggal, Kurir, Driver, Nopol, Status (Tujuan = diantar ke penerima, Agent = diserahkan ke agen; bila Agent, pilih Agen) dan Keterangan. Daftar DRS memuat Status (Tujuan/Agent) dan Create DRS (pembuat DRS).",

    href: "/manifest",
  },
  {
    id: "customer",
    title: "Customer dan Penerima",
    keywords: [
      "customer",
      "pelanggan",
      "penerima",
      "consignee",
      "pemasaran",
      "penjualan",
      "marketing",
    ],
    answer:
      "Modul > Pemasaran/Penjualan. Tab Customer dan Penerima: cari, tambah (klik + Tambah), ubah dan hapus. Form Customer seperti aplikasi lama, dengan tiga bagian. Data Customer: Nama, Alamat, Kabupaten, No. Telp, Fax, Nama Kontak, Email, Marketing, Cabang, Term, POD (Not Required/Required), Jenis Biaya, Status (ON/OFF) dan WA Notif (ON/OFF; ON = customer itu boleh menerima notifikasi WhatsApp, default OFF). NPWP: NPWP, Nama NPWP, Alamat 1 dan 2, Kota, Kode Pos. Data Account: Akun (kosongkan, otomatis CUST + id 4 digit, misalnya CUST0005), Debit Account dan Credit Account (dari daftar Perkiraan aktif) dan Max Debt (batas piutang Rp; kosong = tanpa batas; baru dicatat, belum memblokir AWB). Status OFF menyembunyikan customer dari pilihan Customer di Booking dan Entry AWB; AWB lama tetap memakai customer itu. Daftar Customer: Cust. ID, Nama, Akun, No. Telp, Nama Kontak, Marketing, Cabang, Status. Form Penerima: Nama, Alamat 1 dan 2, Kabupaten, No. Telp, Fax, PIC, Email, Customer, Cabang dan Status (ON/OFF); penerima OFF tidak muncul di pilihan Penerima. Pengguna cabang hanya bisa mengubah data cabangnya sendiri; data 'Semua cabang' hanya bisa dibuat admin. Data yang dihapus tetap tercatat di AWB lama.",
    href: "/marketing",
  },
  {
    id: "invoice",
    title: "Invoice dan pembayaran",
    keywords: [
      "invoice",
      "tagihan",
      "faktur",
      "bayar",
      "pembayaran",
      "receipt",
      "void",
      "piutang",
      "tanggal pengingat",
      "tgl pengingat",
      "tanggal tutup",
      "tgl tutup",
    ],
    answer:
      "Modul > Keuangan > Invoice (atau Invoice (New)). Buat draft dengan memilih customer dan AWB (satu AWB hanya di satu invoice aktif), lalu Terbitkan (nomor INV-…). Catat pembayaran sebagian atau penuh; status Belum dibayar/Sebagian/Lunas dihitung otomatis. Setelah faktur diterima pelanggan, isi Serah Terima Faktur di detail invoice (tanggal terima dan nama penerima, hak Invoice: ubah; tanggal tidak boleh sebelum tanggal invoice atau di masa depan); datanya tampil di Report AR. Di bagian Tgl. Pengingat dan Tgl. Tutup (invoice terbit, hak Invoice: ubah) isi tanggal pengingat penagihan (terisi tanggal jatuh tempo, tidak boleh sebelum tanggal invoice) dan tanggal tutup (hanya bila sudah Lunas, tidak boleh di masa depan; otomatis dikosongkan bila pembayaran dibalik). Kedua tanggal ini hanya catatan administrasi, tidak mengubah nominal, jurnal atau umur piutang, dan tampil sebagai kolom di daftar invoice bersama Tgl. Diterima. Di daftar invoice, filter Status bayar: Lunas (Invoice Paid, juga dari Quick Action) atau Belum lunas (terbit tapi belum dibayar penuh). Koreksi: balik pembayaran, lalu VOID dengan alasan dan buat invoice baru.",
    href: "/finance/invoices",
  },
  {
    id: "accounting",
    title: "Akunting (menu seperti web sandbox)",
    keywords: [
      "akunting",
      "akuntansi",
      "jurnal",
      "akun",
      "perkiraan",
      "biaya aktual",
      "tutup periode",
      "cover",
      "laba rugi",
      "arus kas",
      "gp",
      "neraca",
      "neraca saldo",
      "buku besar",
      "general ledger",
    ],
    answer:
      "Menu Akunting mengikuti web sandbox (web asli tidak punya menu Akunting): Data Akun; Assets; Master (General Ledger = akun tanpa induk, Kategori Akun, Kategori Rugi Laba, Master Arus Kas, Master Rugi Laba, Cost Centre, Kategori Assets); Kas Bank (Buku Bank, Kasir Penerimaan Lainnya, Kasir Penerimaan Invoice, Kasir Pembayaran Lainnya, Kasir Pembayaran Vendor, Bukti Jurnal Umum, Rekonsiliasi Bank); Penyesuaian (Kasir = List Posting, Memorial, Penyesuaian Penjualan, Biaya Aktual); Laporan (Neraca, Buku Besar, Rugi Laba, Neraca Saldo, Cover = tutup periode, Arus Kas & Gross Profit). Arus Kas memuat semua mutasi Kas/Bank terposting: bukti kasir boleh memilih Kategori Arus Kas, bila kosong dihitung Operasional; perpindahan antar Kas/Bank dan saldo awal tidak dihitung. Semua laporan memakai jurnal terposting di cabang yang boleh Anda lihat. Jurnal terposting tidak bisa dihapus; koreksi dengan balik jurnal.",
    href: "/akunting/posting",
  },
  {
    id: "kas-bank",
    title: "Kas Bank: kasir penerimaan dan pembayaran",
    keywords: [
      "kas bank",
      "kasir",
      "penerimaan lainnya",
      "pembayaran lainnya",
      "pembayaran vendor",
      "bukti jurnal umum",
      "nomor bukti",
      "posting",
      "buku bank",
      "rekonsiliasi",
      "saldo bank",
    ],
    answer:
      "Akunting > Kas Bank. Customer: tab Customer punya Export Customers, Template Import Customer dan Import Customer; Unique = id customer (lanjutkan dari nomor terakhir (kolom Unique); yang sudah ada akan diubah, sel kosong tidak mengubah isi lama), satu baris salah membatalkan semua. Penerima: tab Penerima punya Template Import dan Import Data (Unique = id penerima). Kendaraan: di Kendaraan Logistik ada Template Import dan Import Vehicle (Kode = kunci; Jenis ID = Jenis Trucking). Vendor: di Data Vendor ada Export Tarif vendor dan import price list (harga flat isi Next Tarif saja; belum dipakai menghitung tagihan). Tarif Customer: Pemasaran/Penjualan > Tarif Customer; pilih Tarif/Kg, Tarif/Koli atau Trucking (untuk Trucking, Service ID = Jenis Trucking), unduh Template Import, isi (Unique lanjutkan dari nomor terakhir; Unique yang sudah ada akan diubah; pilih nama dari dropdown, kode terisi otomatis; Tujuan = cabang), lalu Import; satu baris salah membatalkan semua; Export Tarif untuk mengunduh isi. Tarif ini belum otomatis dipakai menghitung biaya AWB. Import AWB: di daftar AWB (Outbound) buka Import AWB dari Excel, unduh Template Import (kolom seperti aplikasi lama; pilih nama dari dropdown di kolom Origin, Destination, Moda, Service dan lainnya, lalu kolom Code di sebelahnya terisi otomatis; daftar lengkap di sheet Keterangan), lalu Import; maksimal 200 AWB, satu baris salah di pemeriksaan membatalkan file; Grand Total kosong karena file tidak berisi tarif. Kasir Pembayaran Lainnya punya Template Import dan Import (kolom Tanggal, No. Bukti, No. Akun, Nama Akun, Keterangan, Nominal, Posisi D/K): pilih cabang lalu file; baris dengan No. Bukti sama menjadi satu bukti draft, harus ada tepat satu akun Kas/Bank di posisi K dan seimbang; satu salah berarti tidak ada yang tersimpan. Akunting > Assets punya Template Import dan Import (hanya menambah aset baru; satu baris salah berarti tidak ada yang tersimpan). Kasir Penerimaan Lainnya (uang masuk selain invoice), Kasir Pembayaran Lainnya (uang keluar), Kasir Pembayaran Vendor (wajib pilih vendor) dan Bukti Jurnal Umum (Kas/Bank di Kredit): isi Cabang, Nomor Bukti (kosong = otomatis BKM/BKK/BKV/BJU-YYMM-urut), Tanggal, Kas & Bank, Keterangan, Cost Centre (opsional, harus cabang yang sama), lalu baris Kode Rekening, Keterangan, Jumlah dan Posisi (Debet/Kredit). Kas/Bank otomatis mengambil selisih baris (penerimaan: Debet; pembayaran: Kredit). Masukan menyimpan Draft; Posting dan Hapus Nomor Bukti ada di bukti itu atau di Penyesuaian > Kasir. Akun kontrol (piutang, pendapatan, biaya, hutang yang dipetakan cabang) hanya lewat invoice/pembayaran/biaya. Kasir Penerimaan Invoice: pilih invoice belum lunas lalu Terima Pembayaran (jurnal Kas D / Piutang K otomatis). Buku Bank: mutasi akun kas/bank dengan saldo berjalan dan akun lawan. Rekonsiliasi Bank: isi Saldo di Bank per tanggal; Saldo di Sistem dan Selisih tampil otomatis. Hak: Jurnal buat (simpan/hapus draft), Jurnal posting (posting, saldo bank), Jurnal balik. Setiap bukti kasir punya Lampiran: Tambah Lampiran untuk foto nota atau kwitansi (JPG, PNG atau WebP; foto dari HP dikompres otomatis), maksimal 5 per bukti, bisa dihapus. Lampiran tetap bisa ditambah setelah posting karena tidak mengubah jurnal. Perlu hak buat jurnal di cabang bukti tersebut dan pengaturan Cloudinary di server.",
    href: "/akunting/kasir-penerimaan",
  },
  {
    id: "laporan-akunting",
    title: "Neraca, Neraca Saldo, Buku Besar, Assets dan Cost Centre",
    keywords: [
      "neraca",
      "neraca saldo",
      "trial balance",
      "buku besar",
      "aktiva",
      "passiva",
      "assets",
      "aset",
      "penyusutan",
      "cost centre",
      "kategori assets",
    ],
    answer:
      "Akunting > Laporan. Neraca: AKTIVA vs PASSIVA (kewajiban, ekuitas dan laba/rugi berjalan) per tanggal, filter Cabang dan Cost Centre, centang Masukan Saldo Kosong untuk akun bersaldo 0. Neraca Saldo: Saldo Awal Debet/Kredit, Mutasi Debet/Kredit dan Saldo per akun untuk periode; Tampil Induk/Anak (induk menjumlahkan anaknya). Buku Besar: pilih akun, periode dan Cost Centre untuk mutasi dan saldo berjalan. Assets: daftar aktiva tetap (Jenis Aktiva, Kategori, Unit, Tgl/Hrg Perolehan, Kel, Penambahan, Pengurangan, Masa Bulan) dengan penyusutan garis lurus per bulan, akumulasi dan nilai buku dihitung otomatis (tampilan, belum diposting ke jurnal). Kategori Assets berisi COA dan COA Lawan. Cost Centre: kode, nama, cabang dan status; dipakai di kasir dan filter laporan. Hak: Akun dan kategori kelola untuk master; Laporan keuangan lihat untuk laporan.",
    href: "/akunting/neraca",
  },
  {
    id: "template-excel",
    title: "Template Excel: Petunjuk, Keterangan dan Pilihan",
    keywords: [
      "template",
      "excel",
      "import",
      "petunjuk",
      "keterangan",
      "pilihan",
      "dropdown",
      "kode",
    ],
    answer:
      "Setiap Template Import (AWB, Customer, Penerima, Tarif Customer, Kendaraan, Kabupaten, Tarif Vendor, Status Pengantaran, Kasir Pembayaran, Assets, Perkiraan) berisi: sheet isian (yang dibaca saat import); Petunjuk, yang memuat cara memakai, isi tiap kolom, Data yang dipakai (asal menu tiap daftar kode, fungsinya di file itu dan fitur lain yang memakainya), Hubungan dengan fitur lain (apa yang terjadi setelah import) dan aturan file; Keterangan, berisi daftar kode dan nama berdampingan, hanya bantuan dan tidak dibaca saat import; serta Pilihan, sheet tersembunyi sumber dropdown dan rumus kode otomatis. Jangan hapus atau ubah sheet Pilihan. Pilih nama dari dropdown, lalu kode di sebelahnya terisi sendiri. Isi daftar diambil dari data master aktif saat template diunduh, jadi unduh ulang template setelah master berubah.",
  },
  {
    id: "report-transactions",
    title: "Laporan Detail Transaksi dan AWB",
    keywords: [
      "laporan",
      "detail transaksi",
      "awb tertunda",
      "awb termanifest",
      "pending",
      "semua status",
      "export",
      "csv",
    ],
    answer:
      "Laporan > Laporan Cabang: Detail Transaksi (bisa Export CSV dengan hak export), AWB (tab tertunda = belum masuk manifest aktif, termanifest). Laporan > Customer Reports > Semua Status menampilkan status tersimpan, penerima terakhir dan manifest.",
    href: "/branch-reports/transaction-details",
  },
  {
    id: "report-recap",
    title: "Rekap Customer Bulanan dan Omset Harian",
    keywords: [
      "rekap",
      "customer bulanan",
      "omset",
      "omzet",
      "harian",
      "pendapatan",
      "penjualan",
    ],
    answer:
      "Rekap Customer Bulanan: per customer jumlah AWB, koli, berat, total biaya. Rekap Omset Harian: per tanggal dan jenis pembayaran. Omset = biaya yang diisi saat Entry AWB (belum diskon/pajak). Kolom 'AWB data belum lengkap' menunjukkan AWB yang koli/berat/biayanya kosong.",
    href: "/branch-reports/daily-turnover-summary",
  },
  {
    id: "report-gp",
    title: "Gross Profit dan Rekap GP",
    keywords: [
      "gross profit",
      "gp",
      "laba",
      "profit",
      "rekap gp",
      "manifest gp",
      "biaya",
    ],
    answer:
      "Gross Profit / Manifest: Pendapatan = biaya input AWB di manifest, Biaya = biaya aktual dari Akunting, GP = selisihnya. Rekap Gross Profit merangkum per kendaraan. AWB tanpa biaya input atau tanpa biaya aktual dihitung 0 dan jumlahnya ditampilkan.",
    href: "/branch-reports/gross-profit",
  },
  {
    id: "report-ops",
    title: "Laporan Kurir, Inbound, Manifest, Vendor",
    keywords: [
      "kurir",
      "inbound",
      "masuk",
      "manifest outbound",
      "pengantaran",
      "vendor",
      "manifest vendor",
    ],
    answer:
      "Laporan > Laporan Kurir > Harian Kurir: satu baris per kurir aktif cabang dengan Jumlah Terambil (booking SUCCESS PICKUP, termasuk yang sudah diterima di gudang/RECEIVE AT WAREHOUSE) dan Jumlah Miss Pickup (booking MISS PICKUP) yang hasilnya dicatat dalam periode, seperti aplikasi lama, ditambah AWB diantar di DRS (manifest maupun Kurir Kota): berhasil, gagal, retur dan belum ada hasil. Detail Transaksi Inbound: AWB yang tujuannya cabang Anda. Manifest Outbound dan Pengantaran: daftar manifest dan DRS. Manifest Vendor: per vendor yang dipilih saat membuat manifest.",
    href: "/courier-reports",
  },
  {
    id: "report-customer",
    title: "Pengiriman dan POD Kembali",
    keywords: ["pengiriman", "pod", "bukti", "diterima", "customer report"],
    answer:
      "Laporan > Customer Reports: Pengiriman (daftar AWB per customer dengan layanan dan moda) dan POD Kembali (AWB yang tercatat Terkirim beserta penerima dan waktu terima). Pencatatan dokumen POD fisik kembali ke kantor belum tersedia.",
    href: "/customer-reports/shipments",
  },
  {
    id: "report-finance",
    title: "Laporan Keuangan (umur piutang)",
    keywords: [
      "laporan keuangan",
      "ar",
      "aging",
      "umur piutang",
      "jatuh tempo",
      "ap",
      "hutang",
    ],
    answer:
      "Laporan Keuangan menampilkan saldo invoice terbit yang belum lunas per customer per hari ini, dikelompokkan: belum jatuh tempo, 1–30, 31–60, 61–90, lebih dari 90 hari. Hutang vendor/agen ada di Laporan Keuangan > Laporan AP.",
    href: "/financial-reports",
  },
  {
    id: "kurir-kota",
    title: "Kurir Kota (DRS tanpa manifest) dan Print DRS",
    keywords: [
      "kurir kota",
      "drs",
      "lembar pengantaran",
      "delivery sheet",
      "print drs",
      "antar kota",
    ],
    answer:
      "Modul > Operasional / Lembar Pengantaran > Kurir Kota: isi Tanggal, Cabang, Kurir (wajib), Driver, Nopol, Agen dan Keterangan lalu Simpan; DRS No. otomatis (DRS-kode cabang-tahun bulan-urut) bila dikosongkan. Di detail DRS ketik atau scan nomor AWB lalu Tambahkan. AWB harus dalam cakupan cabang Anda, belum Delivered/Cancelled, dan tidak sedang menunggu hasil di DRS lain. Catat hasil antar (Terkirim, Gagal, Retur) per AWB; Terkirim mengubah AWB menjadi Delivered. AWB yang belum punya hasil bisa dihapus dari DRS; DRS tanpa hasil antar bisa dihapus. Print DRS mencetak daftar AWB untuk ditandatangani penerima. Konfirmasi lewat Scan AWB juga mengisi hasil di DRS ini.",
    href: "/delivery-sheets",
  },
  {
    id: "proses-vendor",
    title: "Proses Vendor",
    keywords: ["proses vendor", "vendor", "awb vendor", "pihak ketiga"],
    answer:
      "Modul > Operasional > Proses Vendor: catat AWB yang diteruskan ke vendor (Tanggal, AWB, Vendor, AWB Vendor, Keterangan). Satu AWB hanya boleh punya satu proses vendor aktif; bila salah, hapus lalu catat ulang. Data milik cabang asal atau tujuan AWB yang ada di cakupan Anda. Hak akses: Proses Vendor lihat/tambah/hapus.",
    href: "/vendor-processes",
  },
  {
    id: "rekap-manifest",
    title: "Rekap Manifest",
    keywords: ["rekap manifest", "recap manifest", "manifest bulanan"],
    answer:
      "Laporan > Laporan Cabang > Rekap Manifest: pilih Bulan, Tahun, Cabang (atau semua cabang Anda) dan Jenis Lembar, klik Tampilkan. Tabel menampilkan per manifest total AWB aktif, koli, berat, volume, kendaraan, kurir, vendor dan status. Ekspor Excel: Multiple Sheet = satu sheet per tanggal manifest, One Sheet = semua dalam satu sheet.",
    href: "/branch-reports/rekap-manifest",
  },
  {
    id: "detail-kurir",
    title: "Laporan Detail Kurir",
    keywords: ["detail kurir", "laporan kurir", "sukses", "pending", "failed"],
    answer:
      "Laporan > Laporan Kurir > Laporan Detail Kurir: setiap AWB di DRS (dari manifest maupun Kurir Kota) dengan kurir, asal, tujuan, pengirim, layanan, status, penerima, diterima oleh, tanggal diterima dan L.Time (Lead Time AWB). Status: Sukses = Terkirim, Failed = Gagal atau Retur, Pending = belum dicatat. Filter periode, cabang, kurir dan status; total Sukses/Pending/Failed di atas tabel.",
    href: "/courier-reports/detail",
  },
  {
    id: "cod-asuransi",
    title: "COD, asuransi, PIC dan Lead Time di Entry AWB",
    keywords: [
      "cod",
      "asuransi",
      "nilai barang",
      "biaya cod",
      "pic",
      "lead time",
      "show price",
      "harga di resi",
    ],
    answer:
      "Di Entry AWB isi PIC 1, PIC 2 dan Lead Time setelah data penerima. Di bagian harga: Nilai Barang dan Nilai COD hanya dicatat (tidak menambah Grand Total); Biaya Asuransi dan Biaya COD ikut dijumlahkan ke Total Biaya seperti Biaya Lain, lalu dipotong Discount dan ditambah PPN. Nilai COD tercetak di resi dan di DRS supaya kurir menagih penerima. Show Price Print AWB = Tidak menyembunyikan harga di resi AWB ini, walaupun dicetak dengan tipe Harga.",
    href: "/transactions/new",
  },
  {
    id: "whatsapp-cabang",
    title: "Nomor WhatsApp: satu perusahaan atau per cabang",
    keywords: [
      "whatsapp",
      "wa",
      "qr",
      "nomor wa",
      "notifikasi wa",
      "wa notif",
      "mode wa",
      "blokir",
    ],
    answer:
      "Kantor > Perusahaan > WA Notifikasi > WhatsApp perusahaan: satu nomor untuk seluruh cabang (seperti web asli). Admin klik Hubungkan / periksa WhatsApp sekali, scan QR dari HP (WhatsApp > Perangkat tertaut > Tautkan perangkat), dan semua cabang otomatis memakai nomor itu. Saat QR muncul ada peringatan: koneksi ini bukan WhatsApp Business API resmi, nomor bisa diblokir, pakai nomor khusus. Kalau nomor terputus, logout atau menunggu scan QR, lonceng Notifikasi admin menampilkan peringatan merah (dicek tiap menit); klik untuk scan QR ulang. Supaya nomor tidak mudah diblokir: kirim berjeda ±10 detik, maksimal 200 pesan per nomor per 24 jam (sisanya menunggu), hanya ke customer WA Notif aktif; pakai nomor WhatsApp Business yang sudah lama aktif, minta customer menyimpan nomornya, dan naikkan volume pelan-pelan. Mode satu nomor memakai sesi WhatsApp satu cabang yang dipilih (kosong = cabang pertama), jadi cukup cabang itu yang scan QR. Saat QR muncul ada peringatan: koneksi ini bukan WhatsApp Business API resmi, nomor bisa diblokir, pakai nomor khusus. Panel WhatsApp per cabang: satu gateway melayani semua cabang. Admin memilih cabang dan klik Hubungkan nomor; QR muncul sendiri dan diperbarui otomatis selama 2 menit. Di HP cabang buka WhatsApp > Perangkat tertaut > Tautkan perangkat lalu pindai QR; status menjadi Terhubung. Putuskan koneksi = logout dan hapus sesi cabang itu. Satu nomor tidak bisa dipakai dua cabang. Pesan WhatsApp dari satu cabang dikirim berurutan dengan jeda minimal 10 detik.",
    href: "/office/company",
  },
  {
    id: "whatsapp-notifikasi",
    title: "Notifikasi WhatsApp otomatis",
    keywords: [
      "pesan whatsapp",
      "pesan wa",
      "template wa",
      "notif wa",
      "wa otomatis",
      "kirim wa",
      "customer aktif wa",
    ],
    answer:
      "Sama seperti web asli, ada 4 pesan otomatis di Kantor > Perusahaan > WA Notifikasi > Lihat Pesan Whatsapp: (1) Transaksi ke Pengirim dan (2) Transaksi ke Penerima saat AWB disimpan; (3) Shipment Status ke Pengirim saat AWB berstatus Delivered (diterima, lewat Scan & Konfirmasi, import status, hasil DRS, atau ubah status); (4) Delivery Sheet ke Penerima saat AWB masuk DRS (Kurir Kota) atau DRS manifest dibuat. Penerima tiap pesan tetap; isi pesan dan Status on/off bisa diubah (hak Konfigurasi WhatsApp: update). Variabel seperti {awb}, {namaPengirim}, {namaPenerima}, {alamatPenerima}, {cabangAsal}, {cabangTujuan}, {tglKonos}, {diterima}, {tglDiterima}, {jamDiterima}, {namaKurir}, {namaPerusahaan} diisi dari AWB. Pesan hanya dikirim untuk AWB milik customer yang WA Notif-nya Aktif (Pemasaran > Customer; daftarnya tampil di List Customer Aktif WA Notifikasi) dan bila nomor pengirim/penerima di AWB valid (08…/62…). Nomor pengirim pesan adalah WA cabang yang melakukan kejadian; bila belum terhubung dipakai cabang asal/tujuan AWB. Pesan diantrekan setelah data tersimpan dan dikirim berjeda ±10 detik; gagal kirim dicoba ulang sampai 5 kali dalam 24 jam.",
    href: "/office/company",
  },
  {
    id: "ticketing",
    title: "Ticketing",
    keywords: ["tiket", "ticket", "ticketing", "keluhan", "support"],
    answer:
      "Menu Ticketing sedang dinonaktifkan sementara dan tidak tampil di menu. Untuk keluhan atau permintaan, hubungi admin secara langsung sampai fitur ini diaktifkan kembali.",
  },
  {
    id: "master-data",
    title: "Master Data",
    keywords: [
      "master",
      "master data",
      "area",
      "divisi",
      "layanan",
      "kendaraan",
      "moda",
      "jenis barang",
      "jenis biaya",
      "termin",
      "vendor",
      "shipment status",
      "driver",
      "kurir",
    ],
    answer:
      "Master Data: Area Logistik, Divisi (marketing, driver, kurir), Layanan (moda, layanan, jenis barang, jenis biaya/pembayaran, termin), Kendaraan, Vendor dan Shipment Status. Data bersama hanya bisa diubah admin; data per cabang bisa diubah pengguna cabang yang berhak.",
    href: "/logistics/services",
  },
  {
    id: "users",
    title: "User, grup dan hak akses",
    keywords: [
      "user",
      "pengguna",
      "grup",
      "hak akses",
      "izin",
      "permission",
      "role",
      "admin",
      "akses ditolak",
    ],
    answer:
      "Sistem Setting: Grup User, Manajemen User dan Hak Akses Menu. Nonaktif (Edit user, ubah Status) menolak login sementara dan user tetap tampil; tombol Hapus menghilangkan user dari daftar secara permanen (riwayat transaksi dan audit tetap ada, username dan email tidak bisa dipakai ulang). Hak akses diberikan per grup (lihat, tambah, ubah, hapus, export) dan dibatasi cabang yang ditugaskan ke user. Di Hak Akses Menu, centang kolom Semua pada baris menu untuk langsung memberi Lihat, Tambah, Ubah dan Hapus (yang tersedia untuk menu itu), lalu klik Simpan Perubahan. Menu yang tidak boleh dibuka tidak tampil; 'Akses ditolak' berarti grup Anda belum punya hak tersebut.",
    href: "/group-user",
  },
  {
    id: "office",
    title: "Kantor, cabang dan perusahaan",
    keywords: [
      "kantor",
      "cabang",
      "branch",
      "perusahaan",
      "company",
      "agen",
      "office",
    ],
    answer:
      "Menu Kantor: Perusahaan, Kantor Cabang, Kantor dan Agen. Sistem memakai satu perusahaan: di menu Perusahaan datanya hanya bisa diubah (nama, alamat, logo, pengaturan harga di resi), tidak bisa ditambah atau dihapus. Semua data operasional dan laporan dibatasi ke cabang yang ditugaskan ke user.",
    href: "/office/branches",
  },
  {
    id: "period",
    title: "Periode, tanggal dan zona waktu",
    keywords: [
      "periode",
      "tanggal",
      "utc",
      "zona waktu",
      "jam",
      "filter",
      "31 hari",
      "92 hari",
    ],
    answer:
      "Tanggal dan waktu bisnis di seluruh sistem memakai Asia/Jakarta. Timestamp teknis tetap dikirim sebagai UTC dan ditampilkan dalam waktu Jakarta. Laporan operasional dibatasi 31 hari per tampilan, laporan rekap 92 hari. Jika periode kosong, laporan dan dashboard memakai bulan berjalan.",
  },
  {
    id: "help",
    title: "Tentang chat bantuan",
    keywords: ["chat", "bantuan", "help", "tanya", "riwayat"],
    answer:
      "Chat ini menjawab dari daftar penjelasan fitur di aplikasi (tidak dikirim ke layanan luar). Riwayat chat tersimpan di browser Anda dan terhapus otomatis setelah 10 menit.",
  },
  ...dataEntries,
];
