# Langkah berikutnya: wilayah (provinsi, kabupaten, kecamatan, kelurahan, kode pos)

Dasar: `HANDOFF-2026-12-03-PM.md` (status terkini). Kerjakan berurutan. Satu langkah = satu commit. Setiap commit yang mengubah Excel atau fitur harus memperbarui `guide-data.ts` dan `src/features/help/knowledge.ts` (aturan owner).

## Aturan kerja
- Satu tiket, satu pemilik. Ini kerja Dev 3 (wilayah ada di Dev 1 Master Data, koordinasikan bila perlu).
- Skema hanya lewat migrasi baru. Jangan ubah migrasi yang sudah diterapkan.
- Sebelum migrasi ke Neon: backup `pg_dump`, cek `prisma migrate status`, lalu `prisma migrate deploy`. Jangan `db push`.
- Jangan push tanpa persetujuan owner (Production). Tanpa atribusi asisten di commit.
- Uji di database lokal dulu. Uji impor Excel di database kosong (lihat pola `migrasi/data-*.sql`).

## Langkah 1: form dan daftar kabupaten (kode, bukan skema)
Acuan web asli: kolom Unique No, Kode, Nama, Initial Airport, Provinsi, Cabang, Status (bisa diedit).
1. `src/features/master-data/server/service.ts`
   - Validasi pilihan (sekitar baris 170–260): tambah `case "province"` dengan `tx.province.findFirst` (aktif, belum dihapus), seperti `case "vendor"`.
   - Daftar kabupaten (`case "regency"`, sekitar 539): tambah `initialAirport`, `provinceId`, `branchId`, dan `province: { select: { name: true } }`, `branch: { select: { code: true, name: true } }` ke `select`.
   - Detail (sekitar 842): ikut diperluas.
   - Create dan update (sekitar 1553–1580): `regencyInput.parse` sudah ada. Pastikan `provinceId` dan `branchId` ikut masuk.
2. `src/features/master-data/contracts.ts`
   - `regencyInput` (sekitar 152): tambah `initialAirport` (opsional, maks 10), `provinceId` (opsional), `branchId` (opsional).
   - `masterForms.regency` (sekitar 500): tambah field `initialAirport` (text), `provinceId` (choice `province`), `branchId` (choice `branch`).
   - Kolom daftar: tambah Initial Airport, Provinsi, Cabang.
3. Filter cabang: untuk non-admin, `branchId` harus ada di `actor.branchIds` (aturan `choice branch` sudah ada).
- Selesai bila: form bisa tambah dan ubah kabupaten dengan provinsi dan cabang; daftar menampilkan kolom baru; tes unit `master-data` lulus; `tsc` bersih.

## Langkah 2: template dan import Excel kabupaten
Acuan: template Driver/Kurir (`src/features/imports`, `src/features/master-data/personnel-import-*`) dan dropdown `src/lib/excel/dropdowns.ts`.
- Template kolom: Unique No, Nama Kabupaten, Branch Group (kode cabang dari daftar, dropdown), Status (Y/N). Sheet Petunjuk berisi "Silakan kode nya mengikuti kode yang ada di menu master kantor cabang" dan contoh `1 | Gianyar | 1 | Y`.
- Import: cek baris, cek kode cabang ada, cek duplikat nama per provinsi, satu transaksi per file.
- Selesai bila: template bisa diunduh dan diisi di Excel; import file contoh membuat baris; baris salah membatalkan seluruh file.

## Langkah 3: kecamatan dan kelurahan (skema)
Acuan: Kecamatan = kode, nama, status. Kelurahan = provinsi > kabupaten > kecamatan > kelurahan > kode pos (satu baris).
1. Migrasi baru:
   - `districts.regency_id` (nullable, FK ke `regencies`, index).
   - `villages.district_id` (nullable, FK ke `districts`, index).
   - `postal_codes.village_id` (nullable, FK ke `villages`) atau tabel penghubung. Putuskan dulu dengan owner.
2. Isi relasi untuk data yang sudah ada: cocokkan lewat kode Kemendagri (kolom `code`, sudah ada di `regencies`, `districts`, `villages`). Bila kode kosong, jangan tebak; catat sebagai baris yatim.
3. UI dan Excel kecamatan dan kelurahan mengikuti pola langkah 1 dan 2.
- Selesai bila: kelurahan menampilkan rantai lengkap; tidak ada relasi yang dibuat dari tebakan nama.

## Langkah 4: kode pos
Acuan web asli: kolom Kode Pos dan Id (Id = id baris database, urut 1..n).
- Tampilkan `id` dan `code`. Pastikan `code` unik per kelurahan, bukan global.

## Langkah 5: data wilayah dari web asli
- Ambil lewat fitur Export/Template web asli, bukan scraping halaman (halaman hanya menampilkan sebagian).
- Simpan file mentah di `migrasi/` (tidak di git). Catat tanggal dan jumlah baris di `RUN_LOG.md`.
- Impor ke database lokal dulu, cek jumlah dan relasi, baru ke Neon setelah persetujuan.
- Kabupaten web asli: 504 baris (sumber). Kecamatan dan kelurahan: jumlah belum dihitung.

## Di luar lingkup sekarang (jangan dikerjakan di sini)
- Matriks hak akses web asli (butuh keputusan owner soal padanan izin).
- Import AWB dan template Excel AWB (ditangani Dev 2, lihat handoff terkait).
- Keamanan dan kecepatan (lihat daftar di HANDOFF-2026-12-03-PM.md, butuh tiket sendiri).

## Definisi selesai untuk seluruh wilayah
- Semua lima jenis wilayah punya form, daftar, template, dan import.
- Relasi lengkap; data dari web asli sudah dimuat di Neon setelah persetujuan owner.
- Tes unit dan integrasi lulus; `tsc` bersih; uji manual di browser ukuran 375, 768, dan 1440 px.
