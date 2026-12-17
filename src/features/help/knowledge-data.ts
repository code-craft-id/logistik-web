import type { HelpEntry } from "./knowledge";

/**
 * Help topics about master data: what each list is for, where it is kept and
 * which features read it. Sent to the help AI as material and searched by the
 * local chat. Keep in step with `src/lib/excel/guide-data.ts` (template
 * Petunjuk) when a feature changes.
 */
export const dataEntries: HelpEntry[] = [
  {
    id: "data-urutan-setup",
    title: "Urutan mengisi data master (setup awal)",
    keywords: [
      "setup",
      "urutan",
      "data awal",
      "mulai",
      "persiapan",
      "isi master dulu",
      "data master",
    ],
    answer:
      "Isi data dari yang paling dasar, karena data berikutnya memilih data sebelumnya: 1) Kantor > Perusahaan (nama, logo, aturan harga di resi). 2) Kantor > Kantor dan Kantor Cabang (setiap cabang milik satu kantor; kode cabang dipakai di nomor AWB otomatis). 3) Master Data > Area Logistik (Provinsi, Kabupaten, Kecamatan, Kelurahan, Kode Pos) untuk alamat. 4) Divisi Logistik: Pemasaran (marketing), Driver dan Kurir, masing-masing milik cabang. 5) Layanan Logistik: Moda (dengan pembagi volume), Kategori Layanan, Layanan Pengantaran, Jenis Barang, Jenis Biaya (cara bayar) dan Termin. 6) Kendaraan Logistik: Jenis Kendaraan, Jenis Trucking dan Kendaraan. 7) Vendor dan Layanan Vendor. 8) M. Shipment Status. 9) Sistem Setting: Grup User, Hak Akses Menu dan Manajemen User (form seperti web asli: Code Initial, nama depan dan belakang, Username, Password dan konfirmasinya, Email, Foto, Grup User, Customer, Vendor, Marketing, Level, Kurir, Status dan cabang yang boleh diakses; Customer, Vendor, Marketing, Level dan Kurir tidak wajib dan tidak mengubah hak akses). 10) Pemasaran/Penjualan: Customer, lalu Penerima milik customer. 11) Tarif: tarif Cek Ongkir, Tarif Customer, Tarif Vendor. 12) Akunting: Kategori Akun, Kategori Rugi Laba, Data Akun (Perkiraan), Cost Centre dan Kategori Assets. Setelah itu transaksi bisa berjalan: Booking, AWB, Manifest, DRS, POD Kembali, Invoice dan kasir. Banyak master bisa diisi cepat lewat Template Import Excel.",
    href: "/office/branches",
  },
  {
    id: "data-peta-relasi",
    title: "Peta relasi data: dokumen memakai data apa",
    keywords: [
      "relasi data",
      "hubungan data",
      "peta data",
      "data dipakai",
      "dipakai dimana",
      "pengaruh",
      "terhubung",
    ],
    answer:
      "Booking memakai Cabang (asal/tujuan), Customer, Moda, Layanan, Jenis Barang, Jenis Biaya dan Kurir. AWB (Transaksi) memakai Cabang asal dan tujuan, Customer, Penerima, Marketing, Kurir Pickup BY, Moda, Layanan, Jenis Barang (DOC/PAC), Jenis Biaya (cara bayar) dan tarif Cek Ongkir untuk Harga/Kg. Manifest memakai Cabang, Kendaraan, Kurir (driver manifest) dan Vendor, lalu memuat AWB. DRS (Lembar Pengantaran) memakai Manifest atau Cabang (Kurir Kota), Kurir, Driver, Kendaraan dan AWB. POD Kembali memakai Cabang asal dan tujuan, Driver dan AWB Delivered. Proses Vendor memakai AWB dan Vendor. Invoice memakai Customer dan AWB; pembayaran invoice membuat jurnal di Akun yang dipetakan cabang. Pembayaran Hutang memakai Vendor dan AWB. Kasir dan jurnal memakai Akun, Cabang dan Cost Centre. Laporan membaca dokumen-dokumen ini dan dibatasi ke cabang user: misalnya Report Customer dan Rekap Omset Harian membaca AWB per Jenis Biaya, Rekap Manifest dan Gross Profit membaca Manifest per Kendaraan, Report AR membaca Invoice dan Termin customer, Laporan AP membaca hutang Vendor.",
  },
  {
    id: "data-cabang",
    title: "Data Cabang, Kantor dan Agen: untuk apa",
    keywords: [
      "data cabang",
      "kantor cabang",
      "kode cabang",
      "cabang asal",
      "cabang tujuan",
      "agen",
    ],
    answer:
      "Kantor Cabang (Kantor > Kantor Cabang) adalah dasar hampir semua data: setiap cabang milik satu Kantor, dan kodenya dipakai di nomor AWB otomatis (kode cabang asal + tahun bulan + urut) serta nomor booking dan DRS. Cabang asal AWB mengelola AWB itu (On Site Outbound); cabang tujuan melihatnya di On Site Inbound, Cek Inbound dan laporan inbound. Kurir, Driver, Marketing, Kendaraan, Customer, Penerima, Akun, Cost Centre dan Aset bisa dimiliki cabang. User hanya bisa membuka data cabang yang ditugaskan kepadanya (Manajemen User), jadi cabang juga menentukan isi setiap laporan. Tarif (Cek Ongkir, Tarif Customer, Tarif Vendor) disusun per cabang asal dan tujuan. Agen (Kantor > Agen) dipakai untuk transaksi agen, deposit dan komisi.",
    href: "/office/branches",
  },
  {
    id: "data-area",
    title:
      "Area Logistik (Provinsi, Kabupaten, Kecamatan, Kelurahan, Kode Pos)",
    keywords: [
      "area",
      "provinsi",
      "kabupaten",
      "kecamatan",
      "kelurahan",
      "kode pos",
      "wilayah",
      "kode wilayah",
      "kemendagri",
      "desa",
    ],
    answer:
      "Master Data > Area Logistik berisi wilayah bertingkat: Provinsi, Kabupaten, Kecamatan, Kelurahan dan Kode Pos. Kabupaten dipakai di alamat Customer dan Penerima (kolom Kode Kabupaten di template import); Penerima juga bisa menyimpan Kecamatan, Kelurahan dan Kode Pos. Kabupaten juga menyimpan Initial Airport (kode bandara, diketik manual, otomatis huruf besar), Provinsi (pilih dari Provinsi yang aktif) dan Cabang (Branch Group: cabang yang melayani kabupaten itu); ketiganya opsional dan tampil sebagai kolom di daftar Kabupaten. Tab Kabupaten punya Template Import dan Import Kabupaten (khusus administrator): tata letaknya sama dengan template web asli (baris judul Kabupaten, keterangan dan Contoh Pengisian di samping tabel), sehingga file dari web asli juga bisa langsung diimpor; kolom Unique No. (nomor baris, tidak boleh ganda), Nama Kabupaten (kunci: nama yang sudah ada diperbarui, nama baru ditambah; nama tanpa awalan seperti Gianyar dicocokkan ke Kabupaten Gianyar, tetapi nama seperti Bandung yang punya Kabupaten dan Kota harus ditulis lengkap), Branch Group (kode cabang dari menu Kantor Cabang, ada dropdown) dan Status Y/N; satu baris salah membatalkan seluruh file. Provinsi dan Initial Airport diisi lewat Edit. Wilayah saling terhubung: Kabupaten ke Provinsi, Kecamatan ke Kabupaten, Kelurahan ke Kecamatan dan ke satu Kode Pos (satu kode pos dipakai banyak kelurahan). Daftar Kecamatan menampilkan Provinsi > Kabupaten > Kecamatan; daftar Kelurahan menampilkan rantai lengkap Provinsi > Kabupaten > Kecamatan > Kelurahan > Kode Pos. Di form Kecamatan pilih Kabupaten; di form Kelurahan pilih Kecamatan (nama kecamatan ditulis bersama kabupatennya karena banyak nama kembar) dan Kode Pos (cari dengan awal angka). Untuk data resmi, hubungan ini diisi otomatis dari Kode Kemendagri, bukan dari tebakan nama; data manual tanpa kode dibiarkan tanpa induk sampai diisi lewat Edit. Di Area Logistik hanya Kabupaten yang punya fitur Excel; Provinsi, Kecamatan, Kelurahan dan Kode Pos diisi lewat Tambah dan Edit. Satu kode pos bisa dipakai banyak kelurahan. Area hanya menjelaskan alamat; tarif dan rute pengiriman memakai Cabang, bukan Kabupaten. Data wilayah adalah data resmi seluruh Indonesia (Kepmendagri 2025: 38 provinsi, 514 kabupaten/kota, 7.285 kecamatan, 83.762 kelurahan/desa dan 10.632 kode pos) yang dimasukkan otomatis oleh sistem saat pembaruan aplikasi. Setiap wilayah menyimpan Kode Kemendagri (misalnya 11 = Aceh, 11.01 = Kabupaten Aceh Selatan, 11.01.01.2001 = Keude Bakongan). Kode tidak ditampilkan di tabel, tetapi kolom cari menerima nama atau awal kode (ketik 11.01 untuk semua wilayah di bawah Aceh Selatan), berguna untuk membedakan nama yang sama seperti puluhan desa Sidomulyo. Data lama yang diisi manual tetap ada tanpa kode. Admin (dengan hak tambah, ubah, hapus) tetap bisa menambah, mengubah, menghapus dan menonaktifkan data wilayah seperti master lain; data tambahan manual tidak punya kode.",
    href: "/logistics/areas",
  },
  {
    id: "data-divisi",
    title: "Divisi Logistik: Marketing, Driver dan Kurir",
    keywords: [
      "divisi",
      "marketing",
      "pemasaran",
      "driver",
      "sopir",
      "kurir",
      "data kurir",
    ],
    answer:
      "Master Data > Divisi Logistik. Marketing (Pemasaran): penanggung jawab customer (kolom Marketing di Customer) dan dipilih per AWB di Entry AWB. Kurir: menjemput dan mengantar; dipakai sebagai Pickup BY di AWB, kurir booking (ditugaskan dan scan jemput), kurir manifest (kolom Driver di Cek Transit/Inbound) dan kurir DRS; hasil kerjanya tampil di Harian Kurir dan Laporan Detail Kurir. Data kurir tidak punya akun login; untuk menautkan akun login ke satu kurir, pilih kurir itu di kolom Kurir (tidak wajib) pada Manajemen User. Satu kurir hanya untuk satu akun, dan tautan ini tidak mengubah hak akses. Driver: pengemudi di DRS (Kurir Kota) dan POD Kembali. Ketiganya bisa dimiliki cabang: pengguna cabang memilih orang dari cabangnya (atau yang tidak terikat cabang), dan kurir booking harus dari cabang asal booking. Excel: di tab Pemasaran, Driver dan Kurir ada Download Template dan Import (tampil untuk grup yang punya hak tambah). File memakai format .xls seperti aplikasi lama, maksimal 512 KB dan 500 baris; isi data mulai baris 4, kolom CABANG diisi kode atau nama cabang yang diizinkan, Status Y/N. Semua baris diperiksa dulu (KTP, SIM dan telepon tidak ditampilkan di pratinjau), lalu disimpan sekaligus; bila ada satu baris salah tidak ada yang tersimpan.",
    href: "/logistics/division",
  },
  {
    id: "data-layanan",
    title: "Moda, Kategori Layanan dan Layanan Pengantaran",
    keywords: [
      "moda",
      "via moda",
      "pembagi volume",
      "layanan",
      "layanan pengantaran",
      "kategori layanan",
      "service",
      "darat",
      "udara",
      "laut",
    ],
    answer:
      "Master Data > Layanan Logistik. Moda (DARAT, UDARA, LAUT, dll.) menyimpan pembagi volume: Volume = P x L x T dibagi pembagi Moda saat mengisi Dimensi di Entry AWB dan Booking, lalu berat yang dipakai adalah yang terbesar antara volume dan berat aktual. Di popup Dimensi tiap koli juga bisa diberi Biaya Packing (centang, lalu Change untuk mengubah nominal) dan Keterangan; total Biaya Packing ikut terisi di form. Rincian per koli ini tersimpan dan tampil sebagai Detail Dimensi di detail AWB dan slip booking. Layanan Pengantaran (misalnya EXPRESS, REGULER) masuk ke satu Kategori Layanan dan bisa terkait satu Moda. Layanan dipilih di Booking dan AWB, menjadi kunci tarif Cek Ongkir, Tarif Customer dan Tarif Vendor, dan tampil di resi, Tracking, Status Pengantaran dan Report Pengiriman. Moda juga menjadi kunci Tarif Customer dan Tarif Vendor.",
    href: "/logistics/services",
  },
  {
    id: "data-jenis-barang-biaya-termin",
    title: "Jenis Barang, Jenis Biaya (cara bayar) dan Termin",
    keywords: [
      "jenis barang",
      "doc",
      "pac",
      "jenis biaya",
      "jenis pembayaran",
      "cara bayar",
      "cash",
      "kredit",
      "termin",
      "tempo",
    ],
    answer:
      "Master Data > Layanan Logistik. Jenis Barang (DOC/PAC) menandai dokumen atau paket di Booking dan AWB dan tercetak di resi. Jenis Biaya adalah cara bayar AWB (CASH, TRF/TRANSFER, KREDIT, COD): dipilih di Booking dan AWB, bisa menjadi default di Customer, dan menjadi dasar pembagian pembayaran di Dashboard, Report Customer (kolom CASH, TRF, KREDIT, COD), Rekap Omset Harian dan filter laporan agen. Nama Jenis Biaya sebaiknya tetap CASH, TRF, KREDIT atau COD supaya laporan mengelompokkannya dengan benar. Termin (misalnya 21 Hari) disimpan di Customer dan tampil sebagai KETENTUAN di Report AR (umur piutang).",
    href: "/logistics/services",
  },
  {
    id: "data-kendaraan",
    title: "Kendaraan, Jenis Kendaraan dan Jenis Trucking",
    keywords: [
      "kendaraan",
      "jenis kendaraan",
      "jenis trucking",
      "truk",
      "nopol",
      "armada",
    ],
    answer:
      "Master Data > Kendaraan Logistik. Kendaraan menyimpan nopol, STNK, asuransi dan Jenis Trucking-nya, serta cabang pemilik. Kendaraan dipilih di Manifest (tampil di Cek Transit, Cek Inbound dan Rekap Manifest), di DRS dan di Share Truck. Gross Profit dan Rekap Gross Profit merangkum pendapatan AWB dan biaya aktual per kendaraan. Jenis Trucking mengelompokkan kendaraan dan dipakai sebagai pengganti Layanan pada Tarif Customer jenis Trucking. Kendaraan bisa diisi cepat lewat Template Import di halaman Kendaraan.",
    href: "/logistics/vehicles",
  },
  {
    id: "data-vendor",
    title: "Vendor dan Layanan Vendor: untuk apa",
    keywords: [
      "data vendor",
      "layanan vendor",
      "pemasok",
      "mitra",
      "tarif vendor",
      "akun vendor",
      "bagi hasil",
      "komisi vendor",
    ],
    answer:
      "Master Data > M. Vendor. Vendor adalah pihak luar yang meneruskan kiriman. Vendor dipilih di Manifest (Manifest Vendor, Cek Inbound Agen), Proses Vendor (AWB yang diteruskan beserta AWB vendor), Share Truck, Kasir Pembayaran Vendor dan Pembayaran Hutang; hutangnya tampil di Laporan AP. Form Data Vendor seperti aplikasi lama: Nama, Alamat 1 dan 2, Kota, Kode Pos, No. Telp, Fax, Nama Kontak, Email, Cabang, Status, lalu bagian Accounting: Debit Account, Credit Account (Hutang), Credit Account (Pendapatan) (dari daftar Perkiraan aktif, tampil kode | nama), Bagi Hasil (%) (awal 100) dan Komisi (%) (awal 0); akun dan persen ini baru dicatat, belum dipakai jurnal otomatis. Daftar vendor: ID, Nama, Nama Kontak, Kontak, Cabang, Status. NPWP vendor ada di tab NPWP. Layanan Vendor mencatat layanan yang dimiliki vendor. Tarif Vendor (import di Data Vendor) disusun per vendor, layanan, moda dan rute cabang, tetapi belum dipakai menghitung tagihan vendor.",
    href: "/vendor",
  },
  {
    id: "data-shipment-status",
    title: "M. Shipment Status: kode status pengiriman",
    keywords: [
      "shipment status",
      "kode status",
      "status pengiriman",
      "master status",
      "catatan perjalanan",
    ],
    answer:
      "Master Data > M. Shipment Status berisi kode status. Kode 2 (ACCEPTED / DITERIMA) dan 1 (BACK TO OFFICE / RETUR) mengubah AWB menjadi Delivered atau Returned, sama seperti Scan & Konfirmasi. Kode lain yang aktif adalah catatan perjalanan: menambah baris di Tracking tanpa mengubah status AWB. Kode ini dipakai di Import Status Pengantaran (kolom Status). AWB Delivered mengisi tanggal diterima dan lead time, bisa dimasukkan ke POD Kembali, dan memicu WhatsApp Shipment Status ke pengirim bila aktif.",
    href: "/shipment-status",
  },
  {
    id: "data-customer-penerima",
    title: "Data Customer dan Penerima: isian dan pengaruhnya",
    keywords: [
      "data customer",
      "isian customer",
      "penerima",
      "consignee",
      "wa notif",
      "pod",
      "termin customer",
    ],
    answer:
      "Modul > Pemasaran/Penjualan. Customer menyimpan alamat dan Kabupaten, kontak, cabang pemilik, Marketing, Termin, Jenis Biaya default, POD (perlu bukti terima kembali) dan WA Notif. Customer dipilih di Booking dan AWB (data pengirim bisa diambil dari customer), menjadi pemilik Tarif Customer dan Penerima, dan menjadi dasar Invoice, Report AR, Report Customer dan Rekap Customer Bulanan. WA Notif Aktif membuat pesan WhatsApp transaksi dan status dikirim untuk AWB customer itu. Penerima (consignee) adalah alamat tujuan langganan milik customer: memilih Penerima di Entry AWB mengisi nama, alamat dan telepon penerima otomatis. Customer dan Penerima bisa diimport dari Excel; menghapusnya tidak mengubah AWB lama.",
    href: "/marketing",
  },
  {
    id: "data-tarif",
    title: "Tiga jenis tarif: Cek Ongkir, Tarif Customer, Tarif Vendor",
    keywords: [
      "jenis tarif",
      "tarif customer",
      "tarif vendor",
      "tarif umum",
      "harga per kg",
      "beda tarif",
    ],
    answer:
      "Tarif Cek Ongkir (Layanan Pelanggan > Cek Ongkir, Kelola Tarif) disusun per Layanan, cabang asal dan tujuan, dengan Tarif per Kg, Berat Min. dan ETA; inilah yang mengisi Harga/Kg dan Min KG otomatis di Entry AWB. Tarif Customer (Pemasaran/Penjualan > Tarif Customer) adalah harga khusus per customer, layanan (atau Jenis Trucking), moda dan rute, dalam tiga jenis: Tarif/Kg, Tarif/Koli dan Trucking; saat ini disimpan dan bisa diexport, belum otomatis dipakai menghitung biaya AWB. Tarif Vendor (Data Vendor) adalah harga dari vendor per layanan, moda dan rute; disimpan untuk acuan, belum dipakai menghitung tagihan vendor.",
    href: "/customer-service/cek-ongkir",
  },
  {
    id: "data-akun",
    title: "Data Akun (Perkiraan), kategori dan Cost Centre: hubungannya",
    keywords: [
      "data akun",
      "perkiraan",
      "coa",
      "kategori akun",
      "kategori rugi laba",
      "akun induk",
      "kas bank",
      "cost centre",
    ],
    answer:
      "Akunting > Data Akun berisi Perkiraan (kode, nama, jenis, Kategori Akun, Akun Induk, Kategori Rugi Laba, cabang, Kas/Bank, Tampil, Aktif). Kategori Akun mengelompokkan akun; Kategori Rugi Laba menentukan posisi akun di laporan Rugi Laba; Akun Induk membuat Neraca Saldo bisa menjumlahkan anak ke induk; Kas/Bank = Y membuat akun muncul sebagai pilihan Kas & Bank di kasir, Buku Bank dan Rekonsiliasi Bank. Akun dipakai di semua kasir, Bukti Jurnal Umum, Memorial, Biaya Aktual dan jurnal otomatis invoice; akun kontrol (piutang, pendapatan, biaya, hutang) dipetakan per cabang dan hanya diisi lewat invoice, pembayaran atau biaya. Cost Centre (kode, nama, cabang) dipilih di kasir dan menjadi filter Neraca dan Buku Besar. Saldo tampil di Buku Besar, Neraca Saldo, Neraca dan Rugi Laba setelah jurnal diposting. Kategori Assets membawa COA dan COA Lawan untuk aset.",
    href: "/akunting/data-akun",
  },
  {
    id: "data-nonaktif-hapus",
    title: "Nonaktif atau hapus data master: apa bedanya",
    keywords: [
      "nonaktif",
      "hapus master",
      "data lama",
      "status aktif",
      "inactive",
      "tidak muncul",
    ],
    answer:
      "Data master punya Status (Aktif/Nonaktif) dan tombol Hapus. Nonaktif menyimpan data tetapi tidak lagi ditawarkan sebagai pilihan baru, misalnya di dropdown template import dan pilihan kurir booking. Hapus menghilangkan data dari daftar (hapus lunak): AWB, manifest, invoice dan laporan lama tetap menampilkan nama aslinya karena riwayat tidak diubah. Setelah mengubah master, unduh ulang Template Import supaya dropdown dan sheet Keterangan memakai daftar terbaru.",
  },
];
