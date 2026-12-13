# Kelas Bahasa Arab – Materi, Mufradat, Latihan & Perkembangan Belajar

Aplikasi HP untuk kelas bahasa Arab:

- **Guru** memotret halaman materi, lalu memakai **Claude** (di aplikasi Claude milik guru) untuk membaca fotonya. Hasilnya ditempel ke aplikasi, lalu:
  - **materi** disusun ulang dengan rapi (teks Arab berharakat + terjemahan),
  - **kosakata** dikumpulkan ke **kamus** yang diurutkan menurut **huruf hijaiyyah**, lengkap dengan jenis kata, jamak/mudhari', mashdar, fi'il amr, huruf jarr, dan arti. Kata yang sudah ada tidak dimasukkan dua kali.
- **Murid** membaca materi, menghafal kosakata, dan **berlatih kapan saja**: kartu hafalan, tebak arti, tebak kata Arab, jamak/mudhari', mashdar, fi'il amr. Kata yang belum hafal atau sering salah otomatis lebih sering muncul.
- **Pengucapan**: ketuk kosakata (atau teks Arab di materi) untuk mendengar cara membacanya, memakai suara bahasa Arab bawaan HP. Ada tombol 🐢 untuk versi pelan, dan pilihan pengisi suara **laki-laki atau perempuan** (di detail kata, 📈 Progres, atau ⚙️ Atur; berlaku per HP).
- **Beberapa kelas**: setiap kelas punya nama, kode kelas, murid, dan absensi sendiri. Materi bisa untuk satu kelas atau beberapa kelas sekaligus.
- **Absensi** per pertemuan (hadir/telat/izin/sakit/alpa; telat tetap dihitung hadir). Absensi yang sudah disimpan bisa diubah lagi kapan saja.
- **Nilai & perkembangan**: nilai latihan (dengan grafik), jumlah kata yang sudah hafal, kata yang sering salah, kehadiran, dan nilai dari guru (ujian, hafalan, dll.).

Alamat aplikasi (setelah GitHub Pages dinyalakan): `https://latiefbugis-rgb.github.io/kelas-bahasa-arab/`

Data disimpan di **Firebase** milik Anda sendiri (paket gratis *Spark*). Aplikasi ini sendiri **tidak memakai AI** dan tidak perlu API key: pembacaan foto dilakukan guru lewat aplikasi Claude yang sudah dilanggani.

## Pengaturan awal (sekali saja, ±15 menit, sebaiknya dari laptop)

Gunakan **proyek Firebase baru**, terpisah dari aplikasi lain (misalnya husnul-adaa), supaya datanya tidak tercampur.

### 1. Buat proyek Firebase
1. Buka <https://console.firebase.google.com> → **Create a project / Buat proyek** → beri nama, misal `kelas-bahasa-arab` → Google Analytics boleh dimatikan → **Create**.
2. Di halaman proyek, klik ikon **Web `</>`** → nama aplikasi `kelas-arab` → **Register app**. Akan muncul `firebaseConfig = { apiKey: ..., authDomain: ..., ... }`. Biarkan halaman ini terbuka (dipakai di langkah 4).

### 2. Nyalakan login
**Build → Authentication → Get started → Sign-in method**, lalu aktifkan:
- **Email/Password** (untuk guru),
- **Google** (opsional, untuk guru),
- **Anonymous** (untuk murid; murid masuk cukup dengan kode kelas + memilih nama).

Lalu **Authentication → Settings → Authorized domains → Add domain** → `latiefbugis-rgb.github.io`.

### 3. Buat database & pasang aturan keamanan
1. **Build → Firestore Database → Create database** → lokasi `asia-southeast2 (Jakarta)` → **Start in production mode**.
2. Buka tab **Rules**, hapus isinya, lalu tempel seluruh isi file [`firestore.rules`](firestore.rules) dari repo ini.
3. Email guru utama sudah terisi (`thahirlatief92@gmail.com`). Bila ingin mengganti, ubah baris itu (huruf kecil semua). → **Publish**.

### 4. Isi `config.js` di repo ini
Di GitHub, buka file `config.js` → ikon ✏️ (Edit) → ganti setiap `GANTI` dengan nilai dari `firebaseConfig` (langkah 1), (`GURU_EMAILS` sudah berisi email guru utama, sama seperti di aturan) → **Commit changes**. Nilai `firebaseConfig` memang boleh terlihat publik; keamanannya dijaga oleh aturan di langkah 3.

### 5. Nyalakan GitHub Pages
1. Agar bisa memakai GitHub Pages gratis, repo harus **publik**: **Settings → General → Danger Zone → Change visibility → Make public**. (Data murid tetap aman di Firebase, tidak ada di repo.)
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**. Setelah 1–2 menit aplikasi bisa dibuka di alamat di atas.

### 6. Masuk sebagai guru & siapkan kelas
1. Buka alamat aplikasi → **Saya guru** → isi email & password → **Daftar akun baru** (atau *Masuk dengan Google*). Verifikasi email lewat link yang dikirim.
2. **⚙️ Atur → Kelas**: kelas pertama dibuat otomatis. Ketuk **Ubah** untuk memberi nama dan **kode kelas** (misal `arab2026`). Untuk kelas lain, ketuk **+ Tambah kelas** dan beri kode yang berbeda.
3. **👥 Murid → + Tambah murid**: pilih kelasnya, lalu tulis semua nama murid, satu per baris.
4. **⚙️ Atur → 📲** (di samping tiap kelas): undangan berisi link aplikasi dan kode kelas itu langsung terbuka di WhatsApp.
5. (Bila ada) **⚙️ Atur → Guru lain**: tambahkan email guru lain. Mereka masuk lewat **Saya guru** dengan email itu.

## Alur pakai

### Guru: materi dari foto
1. **📖 Materi → 📷 Tambah materi dari foto → 📋 Salin perintah**.
2. Buka aplikasi **Claude**, tempel perintahnya, **lampirkan foto** halaman materi (boleh beberapa foto sekaligus), lalu kirim.
3. Salin **seluruh** jawaban Claude (tombol salin di bawah jawaban), tempel di aplikasi → **Periksa hasil**.
4. Periksa judul, isi materi, dan daftar kosakata. Ketuk kata untuk membetulkan harakat/arti; hilangkan centang untuk tidak memasukkannya. Kata yang sudah ada di kamus ditandai *sudah ada* dan hanya ditautkan ke materi ini.
5. **💾 Simpan**. Materi langsung terlihat oleh murid dan kosakatanya masuk kamus serta latihan.

Untuk materi yang beberapa halaman, buka materinya → **📷 Tambah dari foto** untuk menambah halaman berikutnya ke materi yang sama. Materi juga bisa ditulis atau diubah sendiri (**✍️ Tulis materi sendiri** / **✏️ Ubah**) dengan tanda sederhana: `# ` judul bagian, `- ` butir daftar, `> ` terjemahan, `**tebal**`.

### Guru: percakapan (hiwar) bersuara
1. Buka sebuah materi → **🎬 Percakapan → + Buat percakapan dari materi ini**.
2. (Boleh) isi **permintaan tambahan**, misal *suasana di pasar*. Ketuk **📋 Salin perintah**: isi materi dan kosakatanya ikut tersalin, jadi tidak perlu foto.
3. Tempel di Claude (obrolan baru), kirim, salin seluruh jawabannya, tempel di aplikasi → **Periksa hasil**.
4. Periksa naskahnya: nama & jenis tokoh (👨 laki-laki / 👩 perempuan), urutan kalimat (▲▼), harakat, dan terjemahan. Dengarkan tiap kalimat dengan 🔊. **💾 Simpan**.

Percakapan juga bisa ditulis sendiri (**✍️ Tulis percakapan sendiri**) dan diubah kapan saja lewat ✏️.

Saat diputar, kalimat muncul satu per satu seperti video dan dibacakan dengan suara tokohnya (laki-laki/perempuan). Ada tombol ⏮ ⏭, 🐢 pelan, tampil/sembunyikan arti, dan **🎭 Saya jadi …**: aplikasi berhenti di giliran tokoh itu agar murid mengucapkannya sendiri, lalu murid mengetuk **Lanjut**. Untuk dibagikan sebagai video, rekam layar HP saat percakapan diputar.

### Guru: beberapa kelas
- Pilih kelas di **pojok kanan atas** (muncul bila ada lebih dari satu kelas). Materi, kamus, absensi, murid, dan unduhan mengikuti kelas yang dipilih. **Semua kelas** menampilkan semuanya.
- Materi baru dari foto masuk ke kelas yang sedang dipilih (atau semua kelas bila *Semua kelas*). Ubah lewat materi → **✏️ Ubah → Untuk kelas**.
- Kosakata mengikuti materinya: murid hanya melihat kosakata dari materi kelasnya (ditambah kata yang ditambahkan manual tanpa materi).
- Pindah kelas: **👥 Murid → (nama) → Pindah ke kelas**. Murid itu lalu perlu memasukkan kode kelas yang baru.

### Guru: lainnya
- **🔤 Kamus**: semua kosakata urut hijaiyyah, bisa dicari dan disaring per materi. Ketuk kata untuk mengubah atau menghapus. **+ Tambah kata** untuk menambah manual. **⬇️ Unduh Word** menghasilkan tabel bernomor.
- **✅ Absensi**: pilih tanggal → **✓ Semua hadir** → ubah yang izin/sakit/alpa → **Simpan**. Riwayat ada di bawahnya.
- **👥 Murid**: ringkasan tiap murid (kehadiran, latihan, kata hafal). Ketuk nama untuk melihat grafik nilai latihan, kata yang sering salah, riwayat kehadiran, dan **+ Tambah nilai** (ujian, hafalan, dll.).
- **⚙️ Atur → ✏️ Buka latihan (mode coba)**: mencoba latihan seperti murid (hasilnya tidak disimpan).
- **⚙️ Atur → Unduh**: kamus (Word), rekap perkembangan murid (Excel/CSV), dan cadangan semua data (JSON).
- **Menghapus data latihan**: satu latihan → **👥 Murid → (nama)** → 🗑 di samping latihan; semua latihan satu murid → **🗑 Hapus semua data latihan murid ini**; seluruh kelas → **⚙️ Atur → Hapus data latihan**. Materi, kosakata, absensi, dan nilai dari guru tidak ikut terhapus.

### Murid
1. Buka link → **Saya murid** → masukkan **kode kelas** → pilih nama (sekali saja; berikutnya langsung masuk).
2. **📖 Materi**: baca materi dan kosakatanya. **✏️ Latihan kosakata materi ini** untuk berlatih khusus materi itu.
3. **🔤 Kamus**: semua kosakata urut hijaiyyah. Titik hijau = sudah hafal, merah = sedang dihafal.
4. **✏️ Latihan**: pilih sumber kata (semua / kata yang belum hafal / per materi), jenis latihan, dan jumlah soal. Di akhir latihan ada tombol **🔁 Ulangi kata yang salah**.
5. **📈 Progres**: nilai latihan, kata yang sudah hafal, kata yang sering salah, kehadiran, dan nilai dari guru.

**Pengucapan** memakai suara bahasa Arab bawaan HP. Bila tidak ada suara, pasang dulu:
- **iPhone:** Pengaturan → Aksesibilitas → Konten Lisan → Suara → Arab.
- **Android:** Setelan → Sistem → Bahasa → Output teks ke ucapan → Mesin Google → Instal data suara → Arab.

Sebuah kata dianggap **sudah hafal** setelah dijawab benar minimal 2 kali dan jawaban terakhirnya benar.

## Batas paket gratis Firebase

Aplikasi ini hanya menyimpan teks (tanpa foto/audio), jadi untuk satu kelas pemakaian biasanya jauh di bawah batas gratis (50.000 baca dan 20.000 tulis per hari, 1 GB data). Bila batas terlampaui, Firebase berhenti sementara hingga hari berikutnya. Tidak ada tagihan selama memakai paket Spark.

## Isi folder

| File | Fungsi |
|---|---|
| `index.html`, `app.js` | Tampilan & cara kerja aplikasi |
| `config.js` | Pengaturan Firebase & email guru (diisi sendiri) |
| `firestore.rules` | Aturan keamanan database (ditempel di Firebase Console) |
| `amiri-400.woff2`, `amiri-700.woff2` | Huruf Arab Amiri |
| `sw.js`, `manifest.json`, `icon-*.png` | Supaya bisa dipasang di HP dan tetap terbuka saat offline |

## Sumber

- Huruf: [Amiri](https://github.com/aliftype/amiri), SIL Open Font License (`LICENSE-font.txt`).
- Sistem kamus (kelengkapan kata & urutan hijaiyyah) mengikuti aplikasi *Daftar Mufradat Arab*.
