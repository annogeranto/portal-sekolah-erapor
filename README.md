# Portal Sekolah - E-Rapor Linker

Prototipe portal sekolah berbasis **Next.js 16 + React 19 + Prisma + PostgreSQL** dengan autentikasi multi-role dan modul **E-Rapor Linker** untuk mengekspor nilai siswa ke format Excel yang siap impor ke aplikasi E-Rapor resmi Kemendikbud.

## Fitur Prototipe

- **Autentikasi multi-role**: Admin/TU, Guru/Wali Kelas, Siswa, dan Orang Tua.
- **Master data**: pengguna, kelas, mata pelajaran, pembelajaran (guru + kelas + mapel).
- **Input nilai**: nilai harian dan nilai sumatif dengan bobot per pembelajaran.
- **CBT / Ujian Online**: guru membuat ujian, siswa mengerjakan dengan soal dan pilihan yang diacak, timer, full-screen, deteksi pindah tab, dan pembatasan percobaan.
- **E-Rapor Linker**: rekap nilai per kelas/mapel dan unduh `.xlsx` yang dapat disesuaikan dengan template impor E-Rapor.
- **Notifikasi real-time**: saat guru menambahkan nilai, siswa dan orang tua yang bersangkutan langsung menerima notifikasi via Socket.IO; tersedia halaman notifikasi dan ikon lonceng di navbar.
- **Dashboard per role**: setiap peran melihat data yang relevan.

## Menjalankan di Lokal

1. Pastikan PostgreSQL berjalan dan DATABASE_URL benar. Salin konfigurasi:
   ```bash
   cp .env.example .env
   ```
2. Jalankan migrasi Prisma:
   ```bash
   npx prisma db push
   ```
3. Isi data awal:
   ```bash
   node prisma/seed.mjs
   ```
4. Jalankan dev server:
   ```bash
   npm run dev
   ```
5. Buka http://localhost:3000.

Akun bawaan dari seed:
- Admin: `admin@example.com` / `admin123`
- Guru: `guru@example.com` / `admin123`
- Siswa: `andi@example.com` / `admin123`
- Orang tua: `ortu@example.com` / `admin123`

## Teknologi

- Next.js 16 App Router + React 19 + TypeScript
- Tailwind CSS 4
- Prisma + PostgreSQL
- `jose` untuk JWT session
- `bcryptjs` untuk hash password
- `socket.io` + `socket.io-client` untuk notifikasi real-time
- `xlsx` (SheetJS) untuk ekspor Excel

## Catatan Integrasi E-Rapor

File hasil ekspor disusun dengan kolom `NISN`, `Nama`, `Nilai Harian`, `Nilai Sumatif`, `Nilai Akhir`, `KKM`, `Capaian`, dan `Deskripsi`. Untuk produksi, sesuaikan urutan kolom dan nama sheet agar sama persis dengan template **Download Format Nilai** di aplikasi E-Rapor jenjang masing-masing.

## Catatan Keamanan CBT

Anti-kecurangan yang diimplementasikan:
- Soal dan pilihan jawaban diacak per siswa.
- Halaman ujian meminta full screen dan mendeteksi keluar dari mode full screen.
- Event `visibilitychange` mendeteksi siswa berpindah tab/minimalkan browser (peringatan 3x = ujian dibatalkan).
- Right-click, copy/paste, dan reload dinonaktifkan di halaman ujian.
- Satu sesi aktif per siswa untuk setiap ujian, dengan pembatasan jumlah percobaan.

Untuk ujian berisiko tinggi, pertimbangkan **Safe Exam Browser (SEB)** sebagai lapisan tambahan.

## Selanjutnya

- Sinkronisasi data siswa dari Dapodik.
- Penyesuaian format ekspor `.xls` agar sesuai template E-Rapor jenjang SD/SMP/SMA.
- Modul pengumuman sekolah (announcement) dengan notifikasi otomatis.
- Penyimpanan catatan kecurangan dan tampilan ke guru.
