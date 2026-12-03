## 2026-12-03 23:59 WIB — handoff (kecepatan, keamanan, skema kabupaten; sesi asisten)

- HEAD `9b3e52d` sudah di-push ke `dev3/ready-for-review`. Lokal sama dengan remote. Cek `git status` dulu sebelum mulai.
- Commit hari ini (author Ardiputra614, tanpa atribusi asisten):
  - `d272ae7` sembunyikan Share Truck dan Ticketing, tambah `prisma/seed-migrasi.mjs`.
  - `c05f6b7` minimal password 6 karakter.
  - `86f9b5a` chat bantuan AI: `stream: false`.
  - `ffc258d` tes menu disesuaikan.
  - `eb340d2` panduan bantuan diperbarui.
  - `5dde62f` akun pemilik AI (`HELP_AI_ADMIN`) tanpa hak grup, hanya `/pengaturan-ai`. Timeout AI 30 detik dengan satu kali retry. `maxDuration` 60.
  - `6e4b959` daftar status Status Pengantaran memakai `groupBy` dan cache 60 detik (sekitar 6 detik jadi 0,7 detik pada 300 ribu baris).
  - `faaed50` header keamanan: X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy (kamera saja). X-Powered-By dimatikan.
  - `9b3e52d` kabupaten dapat `initial_airport`, `province_id`, `branch_id`. Migrasi `20261203124715_regency_province_branch`.
- Commit dari remote yang bukan dari sesi ini: `9a69568` sampai `067a7bb` (Quick Action, pemulihan Excel Divisi Logistik, data Area Logistik resmi, tombol hitung di Rekap Transaksi).
- Database: migrasi `20261203124715` sudah diterapkan di Neon (database Vercel) dan di database lokal. Backup Neon sebelum migrasi ada di `migrasi/` (lokal, tidak di git).
- Data di Neon: 144 cabang asli, 33 user uji (password uji, wajib diganti sebelum dipakai publik), 185 izin. Grup AGENT, VENDOR, CUSTOMER, dan JOG belum punya izin. Ada juga data demo dari seed JAK dan BAN.
- Data akunting: 212 perkiraan, 3 kategori akun, 2 kategori laba rugi, 3 cost centre, dan 2 kategori aset dari sandbox. Hanya struktur, tanpa saldo awal. Tabel draft `accounts`, `ledgers`, dan `cashflow_categories` dibiarkan kosong (aturan masih TBD).

### Belum dikerjakan
1. Form kabupaten: kolom Initial Airport, Provinsi, dan Cabang. Perlu `choice: "province"` di validasi `service.ts` (sekitar baris 170 sampai 260), select daftar (sekitar 539), detail (sekitar 842), create dan update (sekitar 1553), serta `regencyInput` dan `contracts.ts`.
2. Template dan import Excel kabupaten. Kolom web asli: Unique No, Nama Kabupaten, Branch Group (kode cabang), Status Y/N.
3. Kecamatan (kode, nama, status), kelurahan (rantai provinsi sampai kode pos), dan kode pos (kode dan id). Relasi `districts.regencyId`, `villages.districtId`, dan link kode pos belum dibuat.
4. Import data wilayah dari web asli lewat template export-nya, bukan scraping halaman.
5. Matriks hak akses web asli belum disalin (228 menu x 14 grup, tidak ada padanan langsung ke `resource:action` kita).
6. Keamanan: belum ada CSP. `npm audit` menyisakan temuan prisma, effect, ws, dan cross-spawn (butuh persetujuan untuk naik versi Prisma). Belum ada rate limit per user untuk AI bantuan. Penguncian login 15 menit bisa dipakai untuk mengunci user sah.
7. Kecepatan: form booking dan transaksi memuat sampai 1000 customer dan 2000 consignee (perlu pencarian sambil mengetik). Di 500 ribu baris, Rekap Manifest sekitar 2 detik, Revenue Marketing sekitar 1,7 detik, dan Laporan AWB sekitar 1 detik.
8. Template Import AWB masih 44 kolom dengan kode ID angka. Ini masukan dari pemilik yang membingungkan. Commit dropdown `4eff8c5` sampai `b049623` perlu diverifikasi sebelum dipakai ulang.
9. Halaman `/pengaturan-ai` 404 untuk `softdevid`, kecuali username login sama persis dengan nilai `HELP_AI_ADMIN` di Vercel. Nilai variabel itu belum dicek.
10. Tes `awb-import-validation` (batas baris) pernah timeout 6 detik sekali, lalu lulus saat diulang.

Jangan push tanpa persetujuan owner (Production). Tanpa atribusi asisten di commit.
