# Kelas At Takallum

Salinan aplikasi **Kelas Bahasa Arab** (folder utama repo ini) yang dipakai untuk kelas At Takallum. Sistemnya akan disesuaikan sendiri, tanpa mengubah aplikasi Kelas Bahasa Arab.

Alamat aplikasi: `https://latiefbugis-rgb.github.io/kelas-bahasa-arab/at-takallum/`

## Yang berbeda dari Kelas Bahasa Arab
- **Materi dari PDF**: guru melampirkan PDF materi di aplikasi Claude (bisa juga foto). Claude memisahkannya **per bab**, dan setiap bab berisi:
  1. **Materi** (teks Arab berharakat + terjemahan),
  2. **Latihan pemahaman**: pilihan ganda, benar/salah, dan isian singkat, lengkap dengan kunci jawaban dan pembahasan,
  3. **Kosakata** bab itu.
  PDF yang tebal bisa dikirim bertahap: setelah memeriksa beberapa bab, ketuk **+ Tempel bab berikutnya** lalu kirim "lanjutkan" di Claude.
- **Kamus per bab dan kamus lengkap**: di menu 🔤 Kamus pilih "Kamus lengkap (semua bab)" atau satu bab. Kamus yang sedang dipilih bisa diunduh sebagai file Word. Kata yang muncul di beberapa bab hanya disimpan sekali dan tercatat di semua bab itu.
- **Latihan → 🧠 Pemahaman materi**: murid mengerjakan soal satu bab atau semua bab (diacak). Nilainya tersimpan dan terlihat oleh guru. Guru dapat mengubah, menambah, atau menghapus soal lewat 📖 Materi → buka bab → ✏️ Kelola soal.

## Terpisah dari Kelas Bahasa Arab
- **Database sendiri**: memakai proyek Firebase baru, jadi murid, kelas, materi, dan kamusnya tidak tercampur.
- **Simpanan offline sendiri** (service worker `takallum-…`) dan **pengaturan HP sendiri** (`takallum-…`).
- Bisa dipasang di HP sebagai aplikasi terpisah dengan nama "At Takallum".
- Perbaikan di aplikasi Kelas Bahasa Arab **tidak otomatis** ikut ke sini: perlu disalin manual bila diinginkan.

## Pengaturan awal
Ikuti langkah 1–3 dan 6 di [README utama](../README.md#pengaturan-awal-sekali-saja-15-menit-sebaiknya-dari-laptop), dengan perbedaan berikut:

1. Buat **proyek Firebase baru**, misalnya `kelas-at-takallum` (jangan memakai proyek `kelas-bahasa-arab`).
2. Nyalakan login yang sama (Email/Password, Google, Anonymous) dan tambahkan domain `latiefbugis-rgb.github.io`.
3. Buat Firestore, lalu tempel isi file [`firestore.rules`](firestore.rules) **dari folder ini**.
4. Isi [`config.js`](config.js) **di folder ini**: ganti setiap `GANTI` dengan nilai `firebaseConfig` dari proyek baru.
5. GitHub Pages tidak perlu diatur lagi: aplikasi ini ikut terbit bersama repo.
