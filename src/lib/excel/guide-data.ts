import type { GuideData } from "./template-guide";

/**
 * What each master list in a template is, where it is maintained and which
 * features read it. Shown on the Petunjuk sheet ("Data yang dipakai"), so a
 * person filling a file knows why a code matters. Keep in step with the
 * in-app help (src/features/help/knowledge.ts) when a feature changes.
 */
const MASTER = {
  cabang: {
    name: "Cabang",
    menu: "Kantor > Kantor Cabang",
    link: "Cabang asal mengelola AWB (On Site Outbound); cabang tujuan melihatnya di On Site Inbound, Cek Inbound dan laporan inbound. Hak akses dan semua laporan dibatasi ke cabang user.",
  },
  customer: {
    name: "Customer",
    menu: "Modul > Pemasaran/Penjualan > Customer",
    link: "Dipakai di Entry AWB, Booking, Import AWB, Tarif Customer, Penerima, Invoice, Report AR, Report Customer, Rekap Customer Bulanan dan notifikasi WhatsApp (bila WA Notif Aktif).",
  },
  moda: {
    name: "Moda",
    menu: "Master Data > Layanan Logistik > Moda",
    link: "Pembagi volume (P x L x T) saat mengisi Dimensi di Entry AWB dan Booking; kunci Tarif Customer dan Tarif Vendor; tampil di resi dan Report Pengiriman.",
  },
  service: {
    name: "Service (Layanan)",
    menu: "Master Data > Layanan Logistik > Layanan Pengantaran",
    link: "Kunci tarif Cek Ongkir, Tarif Customer dan Tarif Vendor; tampil di resi, Tracking, Status Pengantaran dan Report Pengiriman.",
  },
  trucking: {
    name: "Jenis Trucking",
    menu: "Master Data > Kendaraan Logistik > Jenis Trucking",
    link: "Jenis kendaraan di data Kendaraan dan pengganti Service pada tarif Trucking.",
  },
  goods: {
    name: "Doc/Pack (Jenis Barang)",
    menu: "Master Data > Layanan Logistik > Jenis Barang",
    link: "Jenis kiriman DOC/PAC di AWB dan Booking; tercetak di resi.",
  },
  cost: {
    name: "Jenis Pembayaran (Jenis Biaya)",
    menu: "Master Data > Layanan Logistik > Jenis Biaya",
    link: "Pembagian CASH, TRF, KREDIT dan COD di Dashboard, Report Customer dan Rekap Omset Harian; filter jenis pembayaran di laporan agen.",
  },
  courier: {
    name: "Pickup BY (Kurir)",
    menu: "Master Data > Divisi Logistik > Kurir",
    link: "Kurir yang menjemput barang. Kode 0 (Delivery to Office) berarti pelanggan mengantar sendiri ke kantor. Kurir yang sama dipakai di Booking, DRS dan laporan kurir.",
  },
  marketing: {
    name: "Marketing",
    menu: "Master Data > Divisi Logistik > Pemasaran",
    link: "Penanggung jawab customer, tampil di daftar Customer. Di Entry AWB marketing tetap dipilih per AWB.",
  },
  termin: {
    name: "Termin",
    menu: "Master Data > Layanan Logistik > Termin",
    link: "Kolom KETENTUAN di Report AR (umur piutang) mengikuti Termin customer.",
  },
  kabupaten: {
    name: "Kabupaten",
    menu: "Master Data > Area Logistik > Kabupaten",
    link: "Wilayah alamat; dipakai saat mencari dan mengelompokkan customer/penerima. Di menu Kabupaten tiap kabupaten bisa diberi Provinsi, Cabang (Branch Group) dan Initial Airport.",
  },
  vendor: {
    name: "Vendor",
    menu: "Master Data > M. Vendor > Vendor",
    link: "Dipakai di Manifest (vendor), Proses Vendor, Cek Inbound Agen, Pembayaran Hutang dan Laporan AP.",
  },
  status: {
    name: "Status (M. Shipment Status)",
    menu: "Master Data > M. Shipment Status",
    link: "2 DITERIMA membuat AWB Delivered dan 1 RETUR membuat AWB Returned, sama seperti Scan & Konfirmasi; kode lain hanya menambah catatan perjalanan di Tracking. Delivered mengirim WA Shipment Status bila aktif.",
  },
  akun: {
    name: "Akun (No. Akun)",
    menu: "Akunting > Data Akun",
    link: "Baris jurnal. Setelah diposting masuk Buku Besar, Buku Bank (akun Kas/Bank), Neraca Saldo, Neraca dan Rugi Laba.",
  },
  kategoriAkun: {
    name: "Kategori Akun",
    menu: "Akunting > Master > Kategori Akun",
    link: "Mengelompokkan akun di Data Akun dan laporan akunting.",
  },
  induk: {
    name: "Akun Induk",
    menu: "Akunting > Data Akun (atau General Ledger)",
    link: "Neraca Saldo dengan Tampil Induk/Anak menjumlahkan saldo akun anak ke induknya.",
  },
  kategoriRugiLaba: {
    name: "Kategori Rugi Laba",
    menu: "Akunting > Master > Kategori Rugi Laba",
    link: "Menentukan posisi akun di laporan Rugi Laba.",
  },
  kategoriAset: {
    name: "Kategori Aset",
    menu: "Akunting > Master > Kategori Assets",
    link: "Kategori membawa COA dan COA Lawan aset. Penyusutan dihitung di halaman Assets (tampilan, belum diposting ke jurnal).",
  },
} as const;

export type MasterKey = keyof typeof MASTER;

/** One "Data yang dipakai" row: the master, plus what it does in this file. */
export function master(key: MasterKey, use: string): GuideData {
  const m = MASTER[key];
  return { name: m.name, menu: m.menu, use, link: m.link };
}
