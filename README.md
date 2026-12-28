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

### Guru: langganan bulanan (bayar dulu, baru bisa membuka aplikasi)
1. **⚙️ Atur → Kelas → Ubah** → centang **💳 Wajib bayar bulanan**, isi **masa tenggang** (hari), **Simpan**. Kelas yang tidak dicentang tetap gratis.
2. **⚙️ Atur → 💳 Langganan bulanan**: isi **nomor WhatsApp guru** (ditampilkan kepada murid yang langganannya habis).
3. Setiap murid membayar: **👥 Murid → nama murid → ✅ Sudah bayar 1 bulan** (atau **3 bulan**). Bila masih aktif/masa tenggang, perpanjangan dihitung dari tanggal habis; bila sudah lewat, dihitung dari hari ini. Tanggal juga bisa diatur sendiri.
4. Kelas instansi yang dibayar sekaligus: **👥 Murid → ✅ Aktifkan semua 1 bulan**.
5. **📲 Ingatkan yang belum bayar** membuka WhatsApp dengan daftar nama yang belum bayar.

Murid yang langganannya habis (lewat masa tenggang) melihat layar 🔒 dan tidak bisa membuka materi, kamus, maupun latihan. Begitu guru mencatat pembayaran, aplikasi murid terbuka sendiri. Pembatasan ini juga ada di `firestore.rules`, jadi **setiap kali file aturan berubah, tempel ulang ke Firebase → Firestore → Rules → Publish**.

### Guru: urutan materi
Di daftar **📖 Materi**, tahan pegangan **⠿** di kanan sebuah materi lalu geser ke atas/bawah. Urutan langsung tersimpan dan murid melihat urutan yang sama.

### Guru: video materi (YouTube)
1. Unggah video ke YouTube dengan visibilitas **Tidak publik (Unlisted)**, lalu ketuk **Bagikan → Salin link**.
2. Di aplikasi, buka materinya → **🎬 Video → + Tambah video (link YouTube)**.
3. Isi judul, tempel link, lalu **💾 Simpan video**. Video langsung bisa ditonton murid di halaman materi itu.

Video bisa diubah (✏️) atau dilepas dari materi (🗑); video di YouTube tidak ikut terhapus. Satu materi boleh punya beberapa video. Link YouTube Shorts (video tegak) ditampilkan tegak; link langsung ke file .mp4 juga bisa diputar.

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

### Struktur (🧩) di setiap materi
Setiap materi punya bagian **🧩 Struktur** untuk kaidah tata bahasa dan pola kalimat, dengan contoh dari materi. Guru membuka materi, lalu mengetuk **+ Tambah struktur**. Tombol **📋 Salin perintah** sudah memuat teks materi, jadi cukup ditempel ke Claude. Setelah itu, tempel jawaban Claude dan simpan. Materi yang dibuat dari foto juga otomatis mendapat bagian struktur.

### Kuis bareng (🎮 Kuis)
1. Guru membuka **🎮 Kuis**, memilih kosakata (semua atau satu materi), jenis soal, jumlah soal, dan waktu per soal, lalu menekan **Buat kuis**.
2. Murid yang membuka aplikasi melihat tombol **🎮 Ikut kuis** dan masuk ke ruang tunggu. Guru melihat jumlah dan nama peserta.
3. Guru menekan **Mulai**. Setiap soal tampil di layar guru (bisa diproyeksikan) dan di HP murid. Jawaban dibuka otomatis saat waktu habis atau semua sudah menjawab, lengkap dengan diagram sebaran jawaban.
4. Di akhir, tampil peringkat, poin, rata-rata benar, diagram persentase benar per soal, dan sebaran nilai. Hasil bisa dibagikan ke WhatsApp. Hasil tiap murid juga masuk ke riwayat latihannya.
5. Poin: jawaban benar 500 poin ditambah bonus kecepatan sampai 500 poin.
6. **Level**: 1 Mudah (pilihan acak), 2 Sedang (pilihan agak mirip), 3 Sulit (pilihan sangat mirip hurufnya).
7. **Cara main**: 👥 Bersama (guru memandu, ada batas waktu) atau 🧍 Masing-masing (setiap peserta menjawab dengan kecepatannya sendiri tanpa batas waktu, langsung melihat benar/salah, guru memantau kemajuan dan menutup kuis).
8. Setiap soal menampilkan siapa yang salah dan apa pilihannya. Di akhir kuis tampil jawaban setiap peserta (ketuk nama untuk melihat rinciannya) dan daftar yang salah per soal.
9. Kuis yang selesai tetap tersimpan di riwayat. Murid bisa membukanya lagi dari layar Latihan, dan hasil setiap peserta disimpan ke riwayatnya dari HP guru.

Fitur ini memakai aturan baru di `firestore.rules`, jadi aturan Firestore harus dipublikasikan ulang.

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

## Fitur tambahan (Desember 2026)
- **Warna pembicara**: setiap tokoh dalam percakapan punya warna sendiri (nama, gelembung, dan terjemahannya).
- **Kamus**: saring Isim / Fi'il / Harf, kelompok "➕ Di luar pelajaran", dan **📝 Banyak kata** (tulis `كِتَابٌ = buku` per baris atau ucapkan dengan 🎤).
- **Latihan baru**: 🧩 Lengkapi kalimat (dari kalimat materi) dan 🗣️ Bicara (peragakan percakapan; HP mengenali ucapan bahasa Arab).
- **Catatan per murid**: materi yang dibuka, latihan, kuis, dan bicara tercatat per bab; guru melihat **📚 Rincian per bab** dan **📋 Checklist per bab**.
- **🌱 Dasar Bahasa Arab**: ruang terpisah di tab Materi (13 bagian + kuis singkat), isinya di `dasar.js`.
- **Struktur bawaan** untuk Pelajaran 17, 18, dan 24 (dipakai selama guru belum mengisi struktur sendiri).
- **📅 Program belajar**: satu pelajaran per pekan, tugas harian 10–30 menit (disusun untuk ibu-ibu), kotak 7 hari per murid, dan laporan pekan ke WhatsApp.
