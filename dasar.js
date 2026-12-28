// =================================================================
//   ISI BAWAAN: Dasar-dasar bahasa Arab & struktur Pelajaran 17, 18, 24
//   Format isi sama dengan materi: "# judul", baris Arab, "> terjemahan"
// =================================================================
window.DASAR = [
  {
    id: 'huruf', judul: 'Huruf Hijaiyyah', ikon: '🔤',
    pengantar: 'Bahasa Arab ditulis dari kanan ke kiri dengan 28 huruf. Ketuk setiap baris untuk mendengar bunyinya.',
    isi: `# Huruf-huruf hijaiyyah
أ ب ت ث ج ح خ
> alif · ba · ta · tsa · jim · ha · kha
د ذ ر ز س ش ص
> dal · dzal · ra · zai · sin · syin · shad
ض ط ظ ع غ ف ق
> dhad · tha · zha · 'ain · ghain · fa · qaf
ك ل م ن ه و ي
> kaf · lam · mim · nun · ha · wau · ya
# Huruf yang mirip, beda titik
ب ت ث
> ba (1 titik di bawah) · ta (2 titik di atas) · tsa (3 titik di atas)
ج ح خ
> jim (titik di dalam) · ha (tanpa titik) · kha (titik di atas)
# Bentuk sambung
بَيْتٌ
> rumah: huruf ب di awal ditulis pendek ﺑـ
كِتَابٌ
> buku: huruf ك ت ا ب saling bersambung
- Huruf ا د ذ ر ز و tidak bisa disambung ke huruf sesudahnya.`,
    latih: [['ب', 'ba'], ['ت', 'ta'], ['ث', 'tsa'], ['ج', 'jim'], ['ح', 'ha (ح)'], ['خ', 'kha'], ['د', 'dal'], ['ذ', 'dzal'], ['س', 'sin'], ['ش', 'syin'], ['ص', 'shad'], ['ع', "'ain"], ['غ', 'ghain'], ['ق', 'qaf'], ['ك', 'kaf']]
  },
  {
    id: 'harakat', judul: 'Harakat, Sukun, Tanwin, Syaddah', ikon: '◌َ',
    pengantar: 'Harakat adalah tanda baca vokal. Dengan harakat, setiap kata bisa dibaca dengan benar.',
    isi: `# Harakat (tanda vokal)
بَ
> fathah (garis di atas) dibaca a: ba
بِ
> kasrah (garis di bawah) dibaca i: bi
بُ
> dhammah (seperti wau kecil) dibaca u: bu
أَبْ
> sukun (lingkaran kecil): huruf mati, ab
# Tanwin (bunyi -n di akhir kata)
كِتَابٌ
> dhammatain: kitaabun
كِتَابًا
> fathatain: kitaaban
كِتَابٍ
> kasratain: kitaabin
# Syaddah (huruf dobel)
مُدَرِّسٌ
> mudarrisun: huruf ر dibaca dua kali
جِدًّا
> jiddan: sangat
# Bacaan panjang (mad)
بَا
> baa: fathah + alif dibaca panjang
بِي
> bii: kasrah + ya dibaca panjang
بُو
> buu: dhammah + wau dibaca panjang`,
    latih: [['بَ', 'ba'], ['بِ', 'bi'], ['بُ', 'bu'], ['بٌ', 'bun'], ['بًا', 'ban'], ['بٍ', 'bin'], ['بَا', 'baa'], ['بِي', 'bii'], ['بُو', 'buu'], ['أَبْ', 'ab']]
  },
  {
    id: 'alif-lam', judul: 'Alif Lam: Qamariyah & Syamsiyah', ikon: 'ال',
    pengantar: 'اَلْ artinya "si/sang" (kata tertentu). Kadang huruf ل dibaca, kadang tidak.',
    isi: `# Qamariyah: huruf ل dibaca jelas
اَلْقَمَرُ
> al-qamaru: bulan
اَلْكِتَابُ
> al-kitaabu: buku itu
اَلْبَيْتُ
> al-baitu: rumah itu
# Syamsiyah: huruf ل tidak dibaca, huruf sesudahnya didobel
اَلشَّمْسُ
> asy-syamsu: matahari
اَلسَّلَامُ
> as-salaamu: keselamatan
اَلدَّجَاجُ
> ad-dajaaju: ayam
- Huruf syamsiyah: ت ث د ذ ر ز س ش ص ض ط ظ ل ن
- Huruf lainnya qamariyah.
# Tanpa ال dan dengan ال
كِتَابٌ ← اَلْكِتَابُ
> sebuah buku ← buku itu (tanwin hilang saat ada ال)`,
    latih: [['اَلْقَمَرُ', 'al-qamaru (qamariyah)'], ['اَلشَّمْسُ', 'asy-syamsu (syamsiyah)'], ['اَلْبَيْتُ', 'al-baitu (qamariyah)'], ['اَلدَّجَاجُ', 'ad-dajaaju (syamsiyah)'], ['اَلسَّلَامُ', 'as-salaamu (syamsiyah)'], ['اَلْكِتَابُ', 'al-kitaabu (qamariyah)']]
  },
  {
    id: 'jenis', judul: 'Jenis Kata: Isim, Fi\'il, Harf', ikon: '🧱',
    pengantar: 'Setiap kata Arab termasuk salah satu dari tiga jenis ini.',
    isi: `# Isim: kata benda, nama, sifat
بَيْتٌ ، مُعَلِّمَةٌ ، جَمِيلٌ
> rumah, guru perempuan, indah
- Ciri isim: bisa memakai ال atau tanwin.
# Fi'il: kata kerja yang terikat waktu
كَتَبَ
> menulis (sudah: madhi)
يَكْتُبُ
> sedang/akan menulis (mudhari')
اُكْتُبْ
> tulislah! (amr / perintah)
# Harf: kata sambung/kata depan
فِي ، مِنْ ، إِلَى ، عَلَى
> di, dari, ke, di atas
- Harf tidak punya arti lengkap kalau berdiri sendiri.`,
    latih: [['بَيْتٌ', 'isim'], ['كَتَبَ', "fi'il"], ['فِي', 'harf'], ['جَمِيلٌ', 'isim'], ['يَذْهَبُ', "fi'il"], ['مِنْ', 'harf'], ['اُكْتُبْ', "fi'il"], ['إِلَى', 'harf'], ['مُعَلِّمَةٌ', 'isim']]
  },
  {
    id: 'muannats', judul: 'Mudzakkar & Muannats', ikon: '♂♀',
    pengantar: 'Setiap isim berjenis laki-laki (mudzakkar) atau perempuan (muannats). Ciri muannats yang paling umum: huruf ة di akhir.',
    isi: `# Mudzakkar → Muannats
مُعَلِّمٌ ← مُعَلِّمَةٌ
> guru laki-laki ← guru perempuan
طَالِبٌ ← طَالِبَةٌ
> murid laki-laki ← murid perempuan
كَبِيرٌ ← كَبِيرَةٌ
> besar
# Sifat mengikuti yang disifati
بَيْتٌ كَبِيرٌ
> rumah yang besar
حَدِيقَةٌ جَمِيلَةٌ
> kebun yang indah
# Muannats tanpa ة
أُمٌّ ، بِنْتٌ ، شَمْسٌ
> ibu, anak perempuan, matahari`,
    latih: [['مُعَلِّمَةٌ', 'muannats'], ['مُعَلِّمٌ', 'mudzakkar'], ['طَالِبَةٌ', 'muannats'], ['بَيْتٌ', 'mudzakkar'], ['حَدِيقَةٌ', 'muannats'], ['أُمٌّ', 'muannats'], ['قَلَمٌ', 'mudzakkar'], ['بِنْتٌ', 'muannats']]
  },
  {
    id: 'bilangan-kata', judul: 'Mufrad, Mutsanna, Jamak', ikon: '👥',
    pengantar: 'Mufrad = satu, mutsanna = dua, jamak = tiga atau lebih.',
    isi: `# Satu, dua, banyak
مُسْلِمٌ ← مُسْلِمَانِ ← مُسْلِمُونَ
> seorang muslim ← dua muslim ← para muslim
مُسْلِمَةٌ ← مُسْلِمَتَانِ ← مُسْلِمَاتٌ
> seorang muslimah ← dua muslimah ← para muslimah
# Jamak taksir (bentuknya berubah)
كِتَابٌ ← كُتُبٌ
> buku ← buku-buku
بَيْتٌ ← بُيُوتٌ
> rumah ← rumah-rumah
قَلَمٌ ← أَقْلَامٌ
> pena ← pena-pena
- Jamak taksir perlu dihafal satu per satu. Lihat bagian "Jamak" di kamus.`,
    latih: [['مُسْلِمَانِ', 'dua orang (mutsanna)'], ['مُسْلِمُونَ', 'banyak (jamak)'], ['مُسْلِمَةٌ', 'satu (mufrad)'], ['كُتُبٌ', 'banyak (jamak)'], ['مُسْلِمَتَانِ', 'dua orang (mutsanna)'], ['بُيُوتٌ', 'banyak (jamak)'], ['قَلَمٌ', 'satu (mufrad)']]
  },
  {
    id: 'dhamir', judul: 'Kata Ganti (Dhamir)', ikon: '🙋‍♀️',
    pengantar: 'Kata ganti orang. Perhatikan: kepada perempuan memakai bentuk yang berbeda.',
    isi: `# Kata ganti orang
أَنَا
> saya
نَحْنُ
> kami / kita
أَنْتَ
> kamu (laki-laki)
أَنْتِ
> kamu (perempuan)
هُوَ
> dia (laki-laki)
هِيَ
> dia (perempuan)
أَنْتُمْ
> kalian (laki-laki / campuran)
أَنْتُنَّ
> kalian (perempuan)
هُمْ
> mereka (laki-laki / campuran)
هُنَّ
> mereka (perempuan)
# Contoh
أَنَا طَالِبَةٌ
> Saya seorang pelajar (perempuan).
هِيَ أُمِّي
> Dia ibu saya.`,
    latih: [['أَنَا', 'saya'], ['نَحْنُ', 'kami / kita'], ['أَنْتَ', 'kamu (laki-laki)'], ['أَنْتِ', 'kamu (perempuan)'], ['هُوَ', 'dia (laki-laki)'], ['هِيَ', 'dia (perempuan)'], ['هُمْ', 'mereka (laki-laki)'], ['هُنَّ', 'mereka (perempuan)']]
  },
  {
    id: 'isyarah', judul: 'Kata Tunjuk (Isim Isyarah)', ikon: '👉',
    pengantar: 'Untuk menunjuk benda dekat atau jauh, laki-laki atau perempuan.',
    isi: `# Dekat
هٰذَا كِتَابٌ
> Ini buku. (mudzakkar)
هٰذِهِ سَيَّارَةٌ
> Ini mobil. (muannats)
# Jauh
ذٰلِكَ بَيْتٌ
> Itu rumah. (mudzakkar)
تِلْكَ مَدْرَسَةٌ
> Itu sekolah. (muannats)
# Dengan ال: menjadi "... ini"
هٰذِهِ الْحَدِيقَةُ جَمِيلَةٌ
> Kebun ini indah.`,
    latih: [['هٰذَا', 'ini (laki-laki)'], ['هٰذِهِ', 'ini (perempuan)'], ['ذٰلِكَ', 'itu (laki-laki)'], ['تِلْكَ', 'itu (perempuan)']]
  },
  {
    id: 'tanya', judul: 'Kata Tanya', ikon: '❓',
    pengantar: 'Kata tanya yang paling sering dipakai dalam percakapan.',
    isi: `# Kata tanya
مَا هٰذَا؟
> Apa ini?
مَنْ هٰذِهِ؟
> Siapa ini (perempuan)?
أَيْنَ الْمَسْجِدُ؟
> Di mana masjid?
مَتَى تَذْهَبِينَ؟
> Kapan kamu (pr) pergi?
كَيْفَ حَالُكِ؟
> Bagaimana kabarmu (pr)?
كَمْ عُمْرُكِ؟
> Berapa umurmu (pr)?
هَلْ أَنْتِ مُعَلِّمَةٌ؟
> Apakah kamu seorang guru (pr)?
مَاذَا تُرِيدِينَ؟
> Apa yang kamu (pr) inginkan?
لِمَاذَا؟
> Mengapa?`,
    latih: [['مَا', 'apa (benda)'], ['مَنْ', 'siapa'], ['أَيْنَ', 'di mana'], ['مَتَى', 'kapan'], ['كَيْفَ', 'bagaimana'], ['كَمْ', 'berapa'], ['هَلْ', 'apakah'], ['لِمَاذَا', 'mengapa']]
  },
  {
    id: 'jarr', judul: 'Kata Depan (Huruf Jarr)', ikon: '📍',
    pengantar: 'Kata sesudah huruf jarr dibaca kasrah (majrur).',
    isi: `# Huruf jarr
فِي الْبَيْتِ
> di dalam rumah
مِنَ الْمَدْرَسَةِ
> dari sekolah
إِلَى الْمَسْجِدِ
> ke masjid
عَلَى الْمَكْتَبِ
> di atas meja
مَعَ أُمِّي
> bersama ibuku
بِالسَّيَّارَةِ
> dengan mobil
لِلْأَطْفَالِ
> untuk anak-anak
- Perhatikan: الْبَيْتُ menjadi الْبَيْتِ setelah فِي.`,
    latih: [['فِي', 'di dalam'], ['مِنْ', 'dari'], ['إِلَى', 'ke'], ['عَلَى', 'di atas'], ['مَعَ', 'bersama'], ['بِـ', 'dengan'], ['لِـ', 'untuk']]
  },
  {
    id: 'angka', judul: 'Angka 1–10', ikon: '🔢',
    pengantar: 'Angka Arab dan cara membacanya.',
    isi: `# Angka
وَاحِدٌ ١
> satu
اِثْنَانِ ٢
> dua
ثَلَاثَةٌ ٣
> tiga
أَرْبَعَةٌ ٤
> empat
خَمْسَةٌ ٥
> lima
سِتَّةٌ ٦
> enam
سَبْعَةٌ ٧
> tujuh
ثَمَانِيَةٌ ٨
> delapan
تِسْعَةٌ ٩
> sembilan
عَشَرَةٌ ١٠
> sepuluh`,
    latih: [['وَاحِدٌ', '1'], ['اِثْنَانِ', '2'], ['ثَلَاثَةٌ', '3'], ['أَرْبَعَةٌ', '4'], ['خَمْسَةٌ', '5'], ['سِتَّةٌ', '6'], ['سَبْعَةٌ', '7'], ['ثَمَانِيَةٌ', '8'], ['تِسْعَةٌ', '9'], ['عَشَرَةٌ', '10']]
  },
  {
    id: 'ungkapan', judul: 'Ungkapan Sehari-hari', ikon: '💬',
    pengantar: 'Kalimat pendek yang bisa langsung dipakai di rumah dan di kelas.',
    isi: `# Salam & sapaan
اَلسَّلَامُ عَلَيْكُمْ
> Assalaamu 'alaikum
وَعَلَيْكُمُ السَّلَامُ
> Wa 'alaikumus salaam
صَبَاحَ الْخَيْرِ
> Selamat pagi
صَبَاحَ النُّورِ
> Selamat pagi juga
كَيْفَ حَالُكِ؟
> Bagaimana kabarmu (pr)?
بِخَيْرٍ، اَلْحَمْدُ لِلّٰهِ
> Baik, alhamdulillah
# Sopan santun
شُكْرًا
> Terima kasih
عَفْوًا
> Sama-sama
مِنْ فَضْلِكِ
> Tolong (kepada pr)
مَعَ السَّلَامَةِ
> Selamat jalan
# Di rumah
تَعَالَيْ يَا بِنْتِي
> Kemarilah wahai putriku
هَيَّا نَأْكُلْ
> Ayo kita makan`,
    latih: [['شُكْرًا', 'terima kasih'], ['عَفْوًا', 'sama-sama'], ['صَبَاحَ الْخَيْرِ', 'selamat pagi'], ['مَعَ السَّلَامَةِ', 'selamat jalan'], ['مِنْ فَضْلِكِ', 'tolong'], ['بِخَيْرٍ', 'baik'], ['كَيْفَ حَالُكِ؟', 'bagaimana kabarmu?']]
  },
  {
    id: 'kalimat', judul: 'Kalimat Sederhana', ikon: '📝',
    pengantar: 'Dua pola kalimat dasar bahasa Arab.',
    isi: `# Jumlah ismiyyah: diawali isim
اَلْبَيْتُ كَبِيرٌ
> Rumah itu besar.
- Mubtada (pokok kalimat) memakai ال, khabar (keterangan) memakai tanwin.
أُمِّي مُعَلِّمَةٌ
> Ibuku seorang guru.
# Jumlah fi'liyyah: diawali fi'il
ذَهَبَتْ فَاطِمَةُ إِلَى السُّوقِ
> Fatimah pergi ke pasar.
- Untuk pelaku perempuan, fi'il madhi diberi تْ: ذَهَبَ → ذَهَبَتْ
تَطْبُخُ الْأُمُّ الطَّعَامَ
> Ibu memasak makanan.`,
    latih: [['اَلْبَيْتُ كَبِيرٌ', 'Rumah itu besar'], ['أُمِّي مُعَلِّمَةٌ', 'Ibuku seorang guru'], ['ذَهَبَتْ فَاطِمَةُ', 'Fatimah pergi'], ['تَطْبُخُ الْأُمُّ', 'Ibu memasak']]
  }
];

// Struktur bawaan: dipakai bila materi Pelajaran 17/18/24 belum punya bagian struktur
window.STRUKTUR_BAWAAN = {
  17: `# 1. أَنَا ذَاهِبٌ إِلَى ... (saya akan pergi ke ...)
أَنَا ذَاهِبٌ إِلَى حَدِيقَةِ الْحَيَوَانِ
> Saya akan pergi ke kebun binatang.
- ذَاهِبٌ (isim fa'il) = sedang/akan pergi. Untuk perempuan: أَنَا ذَاهِبَةٌ
- إِلَى + kata tujuan, dibaca kasrah: حَدِيقَةِ
- حَدِيقَةُ الْحَيَوَانِ = susunan idhafah (kebun + binatang)
# 2. هَلْ + fi'il mudhari' (pertanyaan ya/tidak)
هَلْ تَأْتِي مَعِي؟
> Apakah kamu ikut bersamaku?
نَعَمْ / لَا
> ya / tidak
# 3. سَـ + fi'il mudhari' = akan
سَأَاتِي مَعَكَ
> Aku akan ikut bersamamu.
- سَـ ditempel di depan fi'il mudhari'.
# 4. هٰذِهِ + isim ber-ال + khabar
هٰذِهِ الْحَدِيقَةُ جَمِيلَةٌ
> Kebun ini indah.
- Khabar mengikuti mubtada: حَدِيقَةٌ (muannats) → جَمِيلَةٌ
# 5. يُوجَدُ ... = ada / terdapat
يُوجَدُ فِيهَا فِيلٌ كَبِيرٌ
> Di dalamnya ada gajah yang besar.
- فِيلٌ كَبِيرٌ = maushuf–sifat: sifat mengikuti kata yang disifati.
# 6. Fi'il amr (perintah) + إِنَّ
اُنْظُرْ إِلَى هٰذِهِ الزَّرَافَةِ
> Lihatlah jerapah ini!
إِنَّهَا طَوِيلَةٌ
> Sungguh ia tinggi.
- إِنَّ + dhamir هَا (dia perempuan) untuk menegaskan.
# 7. مِثْلُ = seperti (menyebut contoh)
مِثْلُ الْحِصَانِ وَالسُّلَحْفَاةِ وَالطَّاوُوسِ
> seperti kuda, kura-kura, dan merak`,
  18: `# 1. أَنَا + sifat (keadaan diri)
أَنَا جَوْعَانُ
> Aku lapar.
- Untuk perempuan: أَنَا جَوْعَى
أَنَا جَوْعَانُ جِدًّا
> Aku lapar sekali. (جِدًّا = sekali / sangat)
# 2. هَلْ تَشْعُرُ بِـ ... ؟
هَلْ تَشْعُرُ بِالْجُوعِ؟
> Apakah kamu merasa lapar?
- شَعَرَ / يَشْعُرُ selalu memakai بِـ (merasa ...).
# 3. سَـ + fi'il mudhari' = akan
سَأَطْبُخُ الْغَدَاءَ
> Aku akan memasak makan siang.
# 4. مَاذَا + fi'il … أَنْ + fi'il mudhari'
مَاذَا تُرِيدُ أَنْ تَأْكُلَ؟
> Apa yang ingin kamu makan?
- Setelah أَنْ, fi'il mudhari' dibaca fathah: تَأْكُلُ → تَأْكُلَ
- Kepada perempuan: مَاذَا تُرِيدِينَ أَنْ تَأْكُلِي؟
# 5. وَ = dan (menyambung dua kata)
اَلدَّجَاجُ وَالْأَرُزُّ
> ayam dan nasi
# 6. سَيَكُونُ = akan (berada / menjadi)
سَيَكُونُ عَلَى الْمَائِدَةِ سَرِيعًا
> Itu akan segera ada di meja makan.
# 7. لَدَيَّ / لَيْسَ لَدَيَّ = saya punya / saya tidak punya
لَيْسَ لَدَيَّ الْكَثِيرُ مِنَ الْعَمَلِ
> Pekerjaanku tidak banyak.
- لَدَيْكَ = kamu punya · لَدَيْهِ = dia punya`,
  24: `# 1. أُرِيدُ + mashdar + مِنْ ... إِلَى ...
أُرِيدُ الذَّهَابَ مِنَ الْمَطَارِ إِلَى الْمَدِينَةِ
> Saya ingin pergi dari bandara ke kota.
- الذَّهَابُ adalah mashdar dari ذَهَبَ, menjadi objek: الذَّهَابَ
- مِنْ ... إِلَى ... = dari ... ke ...
# 2. Isim maushul الَّتِي (yang)
مَا هِيَ الْمُوَاصَلَاتُ الَّتِي أَسْتَطِيعُ اسْتِخْدَامَهَا؟
> Apa saja transportasi yang bisa saya gunakan?
- الَّذِي untuk mudzakkar, الَّتِي untuk muannats & jamak benda.
# 3. لَدَيْكَ = kamu punya
لَدَيْكَ ثَلَاثُ خِيَارَاتٍ
> Kamu punya tiga pilihan.
# 4. يُمْكِنُ أَنْ ... بِـ ... أَوْ ...
يُمْكِنُ أَنْ تَذْهَبَ بِالْقِطَارِ أَوْ سَيَّارَةِ الْأُجْرَةِ
> Kamu bisa pergi dengan kereta atau taksi.
- بِـ = dengan (kendaraan) · أَوْ = atau
# 5. Isim tafdhil أَفْعَلُ = lebih ...
أَيُّهَا أَسْرَعُ؟
> Mana di antaranya yang lebih cepat?
اَلْقِطَارُ أَسْرَعُ
> Kereta lebih cepat.
- سَرِيعٌ (cepat) → أَسْرَعُ (lebih cepat) · كَبِيرٌ → أَكْبَرُ · جَمِيلٌ → أَجْمَلُ
# 6. تَسْتَطِيعُ أَنْ ... = kamu bisa ...
تَسْتَطِيعُ أَنْ تَشْتَرِيَ التَّذَاكِرَ مِنَ الدَّوْرِ الْأَرْضِيِّ
> Kamu bisa membeli tiket di lantai dasar.
# 7. سَـ + dua fi'il dengan وَ
سَأَذْهَبُ وَأَشْتَرِي التَّذَاكِرَ
> Saya akan pergi dan membeli tiketnya.`
};
