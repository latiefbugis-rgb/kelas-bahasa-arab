// Kelas At Takallum – materi dari PDF/foto (lewat Claude) per bab, latihan pemahaman materi,
// kamus mufradat per bab & lengkap (urut hijaiyyah), latihan & hafalan, absensi, nilai, dan perkembangan belajar.
// Data disimpan di Firebase (Firestore). Aplikasi ini sendiri tidak memakai AI.
'use strict';

// =================================================================
//                              ALAT BANTU
// =================================================================
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const tglStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => tglStr(new Date());
const HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const fmtTgl = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const fmtWaktu = t => { const d = new Date(t); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}.${pad(d.getMinutes())}`; };
const acak = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const AR_RE = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g;
const banyakArab = s => { const a = (String(s).match(AR_RE) || []).length, l = (String(s).match(/[A-Za-z]/g) || []).length; return a > 0 && a >= l; };

function toast(t) {
  const s = $('#toast span'); s.textContent = t; s.style.display = 'inline-block';
  clearTimeout(toast.h); toast.h = setTimeout(() => s.style.display = 'none', 2600);
}
function say(html) { $('#app').innerHTML = html; window.scrollTo(0, 0); }
function bukaSheet(html) { $('#sheetIn').innerHTML = html; $('#sheet').style.display = 'flex'; $('#sheetIn').scrollTop = 0; }
function tutupSheet() { $('#sheet').style.display = 'none'; $('#sheetIn').innerHTML = ''; }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') tutupSheet(); });
function unduh(isi, nama, tipe) {
  const blob = isi instanceof Blob ? isi : new Blob([isi], { type: tipe });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function salin(t) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) { } ta.remove(); return ok;
  }
}
function errTeks(e) {
  const c = (e && e.code) || '';
  if (c.includes('permission')) return 'Tidak punya izin. Coba keluar lalu masuk lagi.';
  if (c.includes('unavailable')) return 'Tidak ada internet.';
  return (e && e.message) || String(e);
}
function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }

// =================================================================
//            PENGUCAPAN (suara bahasa Arab bawaan HP)
// =================================================================
let suaraAr = null, suaraDicek = false, suaraList = [];
// Pilihan pengisi suara (per HP): g = 'L' (laki-laki) / 'P' (perempuan), uri = suara tertentu
let SUARA = (() => { try { return JSON.parse(localStorage.getItem('takallum-suara')) || { g: 'L', uri: '' }; } catch (e) { return { g: 'L', uri: '' }; } })();
// Jenis kelamin suara ditebak dari namanya (nama suara berbeda di tiap HP)
const SUARA_P = /laila|layla|hoda|zariyah|salma|fatima|amina|mouna|iman|noura|rana|sana|reem|amany|zeina|mariam|female|woman|perempuan/i;
const SUARA_L = /maged|majed|tarik|naayf|hamed|shakir|hamdan|fahed|moaz|omar|rami|bassel|taim|jamal|\bali\b|salim|hedi|abdullah|kareem|\bmale\b|man\b|laki/i;
const jenisSuara = v => SUARA_P.test(v.name) ? 'P' : SUARA_L.test(v.name) ? 'L' : '';
function cariSuara() {
  if (!('speechSynthesis' in window)) return;
  const v = speechSynthesis.getVoices(); if (v.length) suaraDicek = true;
  suaraList = v.filter(x => /^ar/i.test(x.lang));
  suaraAr = suaraList.find(x => /^ar[-_]SA/i.test(x.lang)) || suaraList[0] || null;
}
// Suara yang dipakai + tinggi nada; bila tidak ada suara sesuai pilihan, nada diubah agar terdengar berat/ringan
// g: paksa jenis suara; tanpa g memakai pilihan pengguna
function suaraDipakai(g) {
  const G = g || SUARA.g;
  let v = SUARA.uri && suaraList.find(x => x.voiceURI === SUARA.uri);
  if (v && (!g || jenisSuara(v) === g)) return { v, pitch: 1, tiruan: false };
  v = G && suaraList.find(x => jenisSuara(x) === G && /^ar[-_]SA/i.test(x.lang)) || G && suaraList.find(x => jenisSuara(x) === G);
  if (v) return { v, pitch: 1, tiruan: false };
  v = suaraAr; const jv = v ? jenisSuara(v) : '';
  if (!G || jv === G) return { v, pitch: 1, tiruan: false };
  return { v, pitch: G === 'L' ? 0.7 : 1.35, tiruan: true };
}
function simpanSuara(o) { SUARA = Object.assign({}, SUARA, o); try { localStorage.setItem('takallum-suara', JSON.stringify(SUARA)); } catch (e) { } }
function pilihanSuaraHtml(ringkas) {
  cariSuara();
  const d = suaraDipakai();
  const chip = (g, n) => `<button data-sg="${g}" class="${!SUARA.uri && SUARA.g === g ? 'on' : ''}">${n}</button>`;
  return `<div class="suaraBox" style="${ringkas ? 'margin-top:10px' : ''}">
    ${ringkas ? '<div class="mu" style="margin-bottom:4px">Pengisi suara:</div>' : '<div class="mu">Pilih pengisi suara untuk pengucapan kosakata dan materi. Pilihan ini hanya berlaku di HP/tablet ini.</div>'}
    <div class="chips" style="${ringkas ? '' : 'margin-top:8px'}">${chip('L', '👨 Laki-laki')}${chip('P', '👩 Perempuan')}${ringkas ? '' : `<button data-ucap="اَلسَّلَامُ عَلَيْكُمْ، هٰذَا كِتَابٌ">▶️ Coba</button>`}</div>
    ${!ringkas && suaraList.length > 1 ? `<label>Atau pilih suara yang ada di HP ini</label><select class="suaraSel"><option value="">Otomatis</option>${suaraList.map(v => `<option value="${esc(v.voiceURI)}" ${SUARA.uri === v.voiceURI ? 'selected' : ''}>${esc(v.name)}${jenisSuara(v) ? ` (${jenisSuara(v) === 'L' ? 'laki-laki' : 'perempuan'})` : ''}</option>`).join('')}</select>` : ''}
    ${!ringkas && d.tiruan ? `<div class="mu" style="margin-top:6px">HP ini belum punya suara Arab ${SUARA.g === 'L' ? 'laki-laki' : 'perempuan'}, jadi suara yang ada dibuat lebih ${SUARA.g === 'L' ? 'berat' : 'ringan'}. Suara yang lebih alami bisa dipasang di pengaturan HP (lihat petunjuk di bawah).</div>` : ''}
  </div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('.suaraBox [data-sg]'); if (!b) return;
  simpanSuara({ g: b.dataset.sg, uri: '' });
  const box = b.closest('.suaraBox'), ringkas = !box.querySelector('.suaraSel') && !box.querySelector('[data-ucap]');
  box.outerHTML = pilihanSuaraHtml(ringkas);
  ucap('اَلسَّلَامُ عَلَيْكُمْ');
});
document.addEventListener('change', e => {
  if (!e.target.classList.contains('suaraSel')) return;
  const v = suaraList.find(x => x.voiceURI === e.target.value);
  simpanSuara({ uri: e.target.value, g: v ? jenisSuara(v) || SUARA.g : SUARA.g });
  e.target.closest('.suaraBox').outerHTML = pilihanSuaraHtml(false);
  ucap('اَلسَّلَامُ عَلَيْكُمْ');
});
if ('speechSynthesis' in window) { cariSuara(); speechSynthesis.onvoiceschanged = cariSuara; }
// selesai: dipanggil sekali setelah suara selesai (atau setelah perkiraan waktunya bila suara gagal)
function ucap(t, pelan, g, selesai) {
  // syaddah diletakkan sebelum harakat/tanwin agar dibaca benar (mis. جِدًّا = jiddan)
  t = String(t || '').replace(/\s*\/\s*/g, '، ').replace(/([ً-ِْ])ّ/g, 'ّ$1').trim();
  let sudah = false, tm = null;
  const fin = () => { if (sudah) return; sudah = true; clearTimeout(tm); if (selesai) selesai(); };
  tm = setTimeout(fin, 2500 + t.length * (pelan ? 220 : 130));
  if (!t) return fin();
  if (!('speechSynthesis' in window)) return toast('Browser ini tidak bisa memperdengarkan suara.');
  cariSuara();
  speechSynthesis.cancel();
  try {
    const u = new SpeechSynthesisUtterance(t), d = suaraDipakai(g);
    u.lang = d.v ? d.v.lang : 'ar-SA'; if (d.v) u.voice = d.v;
    u.rate = pelan ? 0.5 : 0.8; u.pitch = d.pitch;
    // onend datang terlambat sedikit; beri jeda agar suara berikutnya tidak memotong
    u.onend = () => setTimeout(fin, 150); u.onerror = () => setTimeout(fin, 150);
    speechSynthesis.speak(u);
  } catch (e) { return toast('Suara tidak bisa diputar di HP ini.'); }
  if (suaraDicek && !suaraAr) toast('Suara bahasa Arab belum terpasang di HP ini. Lihat petunjuk di bawah kata.');
}
const tombolUcap = (t, cls = '') => t ? `<button class="o sm ${cls}" data-ucap="${esc(t)}" aria-label="Dengarkan">🔊</button><button class="o sm ${cls}" data-ucap="${esc(t)}" data-pelan="1" aria-label="Dengarkan pelan">🐢</button>` : '';
function petunjukSuaraHtml() {
  return `<details style="margin-top:8px"><summary>Cara memasang suara Arab lain di HP</summary><div class="mu">
    <b>iPhone/iPad:</b> Pengaturan → Aksesibilitas → Konten Lisan → Suara → Arab → unduh suara laki-laki/perempuan.<br>
    <b>Android/Samsung:</b> Setelan → Manajemen umum → Bahasa → Teks-ke-ucapan → Mesin Google (⚙️) → Instal data suara → Arab → pilih suara.<br>
    Setelah itu tutup lalu buka lagi aplikasi ini.</div></details>`;
}
function infoSuaraHtml() {
  if (!suaraDicek || suaraAr) return '';
  return `<details class="c" style="margin-top:10px"><summary>🔇 Suara bahasa Arab belum terpasang di HP ini</summary><div class="mu">
    <b>iPhone/iPad:</b> Pengaturan → Aksesibilitas → Konten Lisan → Suara → Arab → unduh suara (laki-laki dan/atau perempuan).<br>
    <b>Android:</b> Setelan → Sistem → Bahasa → Output teks ke ucapan → Mesin Google (⚙️) → Instal data suara → Arab.<br>
    Setelah itu tutup lalu buka lagi aplikasi ini.</div></details>`;
}
// Ketuk tombol 🔊 / teks Arab di materi untuk mendengar
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ucap]');
  if (b) { e.stopPropagation(); ucap(b.dataset.ucap, b.dataset.pelan); return; }
  const p = e.target.closest('.isi .pa');
  if (p) ucap(p.textContent);
}, true);

// =================================================================
//                  HURUF HIJAIYYAH & KOSAKATA
// =================================================================
const JENIS = { isim: 'Isim', fiil: "Fi'il", harf: 'Harf' };
const strip = s => String(s || '').replace(/[ً-ٰٟـۖ-ۭ\s]/g, '');
const norm = s => strip(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
const ORDER = 'ابتثجحخدذرزسشصضطظعغفقكلمنوهءي';
const sortKey = s => [...strip(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ت').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')].map(c => { const i = ORDER.indexOf(c); return i < 0 ? 99 : i; });
const cmpKey = (x, y) => { for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] - y[i]; return x.length - y.length; };
const cmpKata = (a, b) => cmpKey(sortKey(a.kata), sortKey(b.kata)) || cmpKey(sortKey(a.jarr || ''), sortKey(b.jarr || ''));
const hurufAwal = w => { const k = sortKey(w.kata)[0]; return k === undefined || k === 99 ? '#' : ORDER[k]; };
const hex = s => [...norm(s)].map(c => c.codePointAt(0).toString(16).padStart(4, '0')).join('');
const idKata = (s, j) => 'k' + hex(s) + (norm(j) ? '_' + hex(j) : '');
const lainLabel = w => w.jenis === 'fiil' ? "Mudhari'" : 'Jamak';
const tampilKata = w => w.kata + (w.jarr ? ' ' + w.jarr : '');
// Kata sudah ada? (dibandingkan tanpa harakat; bentuk jamak/mudhari' ikut diperiksa)
function cariSama(w, daftar) {
  const id = idKata(w.kata, w.jarr);
  const persis = daftar.find(x => x.id === id);
  if (persis || norm(w.jarr)) return persis;
  const n = norm(w.kata);
  return daftar.find(x => !norm(x.jarr) && [x.kata, ...String(x.lain || '').split(/[\/،,]/)].some(f => f && norm(f) === n));
}
function rapikanKata(r) {
  const j = String(r.jenis || '').toLowerCase();
  const jenis = j.includes('fi') ? 'fiil' : j.includes('harf') || j.includes('huruf') ? 'harf' : 'isim';
  const w = { kata: String(r.kata || '').trim(), jenis, lain: String(r.lain || '').trim(), mashdar: String(r.mashdar || '').trim(), amr: String(r.amr || '').trim(), jarr: String(r.jarr || '').trim(), arti: String(r.arti || '').trim() };
  if (jenis !== 'fiil') { w.mashdar = ''; w.amr = ''; w.jarr = jenis === 'harf' ? '' : w.jarr; }
  if (jenis === 'harf') w.lain = '';
  w.id = idKata(w.kata, w.jarr);
  return w;
}

// Perintah untuk Claude: membaca PDF (atau foto) materi, memisahkannya per bab, lalu menjawab
// dalam format yang dipahami aplikasi: materi, latihan pemahaman, dan kosakata untuk setiap bab
const PROMPT_FOTO = `Saya guru bahasa Arab (kelas At Takallum). Terlampir file PDF materi pelajaran (bisa juga berupa foto halaman materi; gabungkan sesuai urutan). Pisahkan isinya per bab, lalu untuk SETIAP bab:
1. Tulis ulang seluruh isi materi bab itu secara rapi dan lengkap, sesuai urutan aslinya.
2. Buatkan latihan soal (8–15 soal) yang memperkuat pemahaman murid terhadap materi bab itu.
3. Kumpulkan semua kosakata (mufradat) bahasa Arab dari bab itu yang perlu dihafal murid.

Balas HANYA dengan satu blok kode JSON, tanpa penjelasan lain, berbentuk:
{"bab":[{"nomor":1,"judul":"","materi":"","latihan":[{"tipe":"pg|bs|isian","soal":"","pilihan":[],"jawaban":"","pembahasan":""}],"kosakata":[{"kata":"","jenis":"isim|fiil|harf","lain":"","mashdar":"","amr":"","jarr":"","arti":""}]}],"lanjut":false}

Jika PDF terlalu panjang sehingga jawabanmu tidak muat, kerjakan beberapa bab pertama saja secara lengkap dan isi "lanjut": true. Saya akan meminta bab berikutnya dengan pesan "lanjutkan"; balas lagi dengan format JSON yang sama, berisi bab-bab berikutnya saja.

Aturan "nomor" dan "judul": nomor dan judul bab sesuai PDF. Jika materi tidak dibagi per bab, anggap seluruhnya satu bab.

Aturan "materi":
- Teks Arab ditulis persis seperti di sumber dan WAJIB berharakat lengkap (jika di sumber tidak berharakat, beri harakat yang benar).
- Tepat di bawah setiap kalimat atau baris Arab, tulis terjemahan bahasa Indonesianya pada baris tersendiri yang diawali "> ".
- Gunakan "# " di awal baris untuk judul bagian, "- " untuk butir daftar, dan baris kosong di antara paragraf. Di dalam JSON, baris baru ditulis sebagai \\n.
- Penjelasan berbahasa Indonesia di sumber ditulis apa adanya. Jangan menambahkan isi yang tidak ada di sumber, kecuali terjemahan.

Aturan "latihan":
- Soal menguji PEMAHAMAN isi bab: makna kalimat dan teks/percakapan, kaidah (qawa'id) yang diajarkan, pemakaian kata dalam kalimat, dan menyusun atau melengkapi kalimat. Jangan hanya menanyakan arti satu kata.
- Campurkan tiga tipe soal:
  - "pg" = pilihan ganda: "pilihan" berisi tepat 4 pilihan, dan "jawaban" ditulis SAMA PERSIS dengan salah satu pilihan.
  - "bs" = pernyataan benar/salah: "jawaban" = "Benar" atau "Salah"; "pilihan" = [].
  - "isian" = jawaban singkat (melengkapi kalimat, menerjemahkan, menjawab pertanyaan pendek): "jawaban" = jawaban yang benar; "pilihan" = [].
- Semua teks Arab di soal, pilihan, dan jawaban WAJIB berharakat lengkap.
- "pembahasan" = penjelasan singkat bahasa Indonesia mengapa jawaban itu benar.
- Jika di PDF sudah ada latihan (tamrin), masukkan juga soal-soal itu beserta jawabannya.

Aturan "kosakata":
- Masukkan setiap isim, fi'il, dan harf penting dari bab itu; jangan memasukkan kata yang sama dua kali dalam satu bab, dan jangan memasukkan nama orang atau tempat.
- Semua teks Arab WAJIB berharakat lengkap pada setiap huruf (termasuk harakat akhir/tanwin untuk isim, misalnya كِتَابٌ).
- Jika isim: "kata" = bentuk mufrad (tunggal); "lain" = bentuk jamaknya (jika lebih dari satu pisahkan dengan " / "; jika memang tidak punya jamak, kosongkan). Jika di materi muncul bentuk jamak, tetap isi "kata" dengan mufradnya. "mashdar", "amr" dan "jarr" kosong.
- Jika fi'il: "kata" = fi'il madhi (walaupun di materi muncul dalam bentuk lain), "lain" = fi'il mudhari', "mashdar" = mashdarnya (jika lebih dari satu pisahkan " / "), "amr" = fi'il amr untuk mukhathab tunggal, misalnya اُكْتُبْ (kosongkan jika tidak memiliki bentuk amr).
- Huruf jarr: isi "jarr" HANYA jika di materi fi'il itu dipakai bersama huruf jarr yang mengubah artinya (misalnya رَغِبَ فِيْ); isi dengan huruf jarr itu saja, berharakat, dan "arti" = arti fi'il bersama huruf jarr tersebut. Selain itu kosongkan.
- Jika harf: "kata" = huruf itu berharakat, kolom lain kosong kecuali "arti".
- "arti" = arti bahasa Indonesia yang ringkas sesuai pemakaiannya di materi (boleh beberapa arti dipisah koma).`;

// ---------- soal latihan pemahaman (disimpan di materi.soal) ----------
// { id, tipe: 'pg' | 'bs' | 'isian', tanya, opsi: [...] (khusus pg), jawab, bahas }
const TIPE_SOAL = { pg: 'Pilihan ganda', bs: 'Benar / salah', isian: 'Isian singkat' };
const idSoal = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const soalMateri = m => m && Array.isArray(m.soal) ? m.soal : [];
const samaJawab = (a, b) => { const f = x => norm(x).toLowerCase().replace(/[.,!?؟،؛:;"'()]/g, ''); return !!f(a) && f(a) === f(b); };
// Bentuk soal dari jawaban Claude atau dari formulir; null bila soalnya tidak lengkap
function rapikanSoal(r) {
  r = r || {};
  const t = String(r.tipe || '').toLowerCase();
  const tanya = String(r.soal ?? r.tanya ?? '').trim(), bahas = String(r.pembahasan ?? r.bahas ?? '').trim();
  let jawab = String(r.jawaban ?? r.jawab ?? '').trim();
  let opsi = (Array.isArray(r.pilihan) ? r.pilihan : Array.isArray(r.opsi) ? r.opsi : []).map(x => String(x ?? '').trim()).filter(Boolean);
  opsi = opsi.filter((x, i) => opsi.indexOf(x) === i);
  if (!tanya) return null;
  let tipe = t.startsWith('b') || t.includes('salah') ? 'bs' : t.startsWith('pg') || t.includes('pilih') || (!t.startsWith('isi') && opsi.length >= 2) ? 'pg' : 'isian';
  if (tipe === 'pg' && opsi.length < 2) tipe = 'isian';
  if (tipe === 'bs') {
    if (/^(salah|false|s$|tidak|خ)/i.test(jawab)) jawab = 'Salah';
    else if (/^(benar|true|b$|ya|ص)/i.test(jawab)) jawab = 'Benar';
    else return null;
  } else if (tipe === 'pg') {
    let cocok = opsi.find(o => o === jawab) || opsi.find(o => samaJawab(o, jawab));
    const huruf = jawab.match(/^([A-Da-d])[.)]?$/);
    if (!cocok && huruf) cocok = opsi['abcd'.indexOf(huruf[1].toLowerCase())];
    if (!cocok) return null;
    jawab = cocok;
  } else if (!jawab) return null;
  return { id: r.id || idSoal(), tipe, tanya, opsi: tipe === 'pg' ? opsi : [], jawab, bahas };
}
const teksSoal = t => esc(t).replace(/\n/g, '<br>');
function ringkasSoalHtml(s, i) {
  return `<span class="tag">${i + 1}. ${TIPE_SOAL[s.tipe]}</span><div dir="auto" class="${banyakArab(s.tanya) ? 'ar' : ''}" style="${banyakArab(s.tanya) ? 'font-size:21px' : ''}">${teksSoal(s.tanya)}</div><div class="mu">Jawaban: <span dir="auto">${esc(s.jawab)}</span></div>`;
}
const labelBab = m => (m.urut != null ? `Bab ${m.urut} · ` : '') + (m.judul || 'Tanpa judul');

// Isi materi: "# judul", "- butir", "> terjemahan", **tebal**, baris kosong = paragraf baru
function renderIsi(t) {
  const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const out = []; let ul = null;
  const tutup = () => { if (ul) { out.push(`<ul>${ul.join('')}</ul>`); ul = null; } };
  for (const raw of String(t || '').split('\n')) {
    const l = raw.trim();
    if (!l) { tutup(); continue; }
    let m;
    if ((m = l.match(/^#{1,3}\s+(.*)/))) { tutup(); out.push(`<h3 dir="auto" class="${banyakArab(m[1]) ? 'pa ar' : ''}">${fmt(m[1])}</h3>`); }
    else if ((m = l.match(/^[-•*]\s+(.*)/))) { (ul = ul || []).push(`<li dir="auto" class="${banyakArab(m[1]) ? 'pa' : ''}">${fmt(m[1])}</li>`); }
    else if ((m = l.match(/^>\s?(.*)/))) { tutup(); out.push(`<p class="tr" dir="auto">${fmt(m[1])}</p>`); }
    else { tutup(); out.push(`<p dir="auto" class="${banyakArab(l) ? 'pa' : ''}">${fmt(l)}</p>`); }
  }
  tutup();
  return out.join('') || '<div class="empty">Materi masih kosong.</div>';
}

// =================================================================
//                              DATA
// =================================================================
let fb = null, ROLE = null, ME = {}, unsub = [];
let CONF = {}, MURID = [], MATERI = [], KATA = [], ABSEN = [], NILAI = [], HASIL = [], PROG = {}, KELAS = [];
// KID = kelas murid (dari kode kelas); AKTIF = kelas yang sedang dipilih guru ('' = semua kelas)
let KID = '', AKTIF = localStorage.getItem('takallum-kelas') || '';
let curTab = null, live = null, pendingKode = null;
const emailUtama = () => (window.GURU_EMAILS || []).map(e => String(e).toLowerCase());
const muridById = id => MURID.find(m => m.id === id);
const urutMurid = () => [...MURID].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
const urutMateri = () => [...MATERI].sort((a, b) => (a.urut ?? 9999) - (b.urut ?? 9999) || (a.t || 0) - (b.t || 0));
const kataMateri = mid => KATA.filter(w => (w.m || []).includes(mid)).sort(cmpKata);
const prog = sid => (PROG[sid] && PROG[sid].k) || {};
const dikuasai = p => !!p && p[0] >= 2 && p[2] === 1;
const kelasById = id => KELAS.find(k => k.id === id);
const urutKelas = () => [...KELAS].sort((a, b) => (a.urut ?? 0) - (b.urut ?? 0) || String(a.nama).localeCompare(String(b.nama), 'id'));
const namaKelas = id => (kelasById(id) || {}).nama || '';
const kidAktif = () => ROLE === 'murid' ? KID : AKTIF;
const materiUntuk = k => urutMateri().filter(m => !k || (m.kelas || []).includes(k));
// Kosakata kelas: yang tertaut ke materi kelas itu, ditambah kata yang tidak tertaut ke materi mana pun
const kataUntuk = k => { if (!k) return [...KATA]; const mids = new Set(materiUntuk(k).map(m => m.id)); return KATA.filter(w => !(w.m || []).length || w.m.some(x => mids.has(x))); };
const muridUntuk = k => urutMurid().filter(m => !k || m.kelas === k);
const materiTampil = () => { const k = kidAktif(); return ROLE === 'guru' && k ? urutMateri().filter(m => (m.kelas || []).includes(k) || !(m.kelas || []).some(x => kelasById(x))) : materiUntuk(k); };
const kataTampil = () => kataUntuk(kidAktif());
const muridTampil = () => muridUntuk(kidAktif());
const tglA = a => a.tgl || a.id;
const kodeOk = k => /^[A-Za-z0-9_-]{4,40}$/.test(k);
async function hapusDocs(refs) { for (let i = 0; i < refs.length; i += 400) { const b = fb.db.batch(); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); } }
function segarkan() {
  if (ROLE === 'murid' && ME.sid && live) { const m = muridById(ME.sid); if (m && kelasById(m.kelas) && !statusBayar(m).boleh) return viewKunci(m); }
  if (live) live();
}
function stopAll() { unsub.forEach(f => { try { f(); } catch (e) { } }); unsub = []; }

// ---------- navigasi bawah ----------
let TABS = [];
function pasangNav(tabs) {
  TABS = tabs;
  $('#navIn').innerHTML = tabs.map(t => `<button data-t="${t.id}"><b>${t.i}</b>${t.n}</button>`).join('');
  $$('#navIn button').forEach(b => b.onclick = () => keTab(b.dataset.t));
  $('#nav').style.display = 'flex';
}
function keTab(id) {
  const t = TABS.find(x => x.id === id) || TABS[0];
  curTab = t.id; live = null; tutupSheet(); stopSuara();
  $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === t.id));
  t.f();
}
function judul() {
  if (ROLE === 'guru') {
    if (AKTIF && KELAS.length && !kelasById(AKTIF)) { AKTIF = ''; localStorage.removeItem('takallum-kelas'); }
    $('#sub').textContent = 'Guru · ' + (AKTIF ? namaKelas(AKTIF) : KELAS.length > 1 ? 'Semua kelas' : namaKelas((KELAS[0] || {}).id));
    const ks = urutKelas();
    $('#hdr').innerHTML = ks.length > 1 ? `<select id="hKelas" aria-label="Pilih kelas" style="min-height:38px;padding:4px 8px;font-size:14px;max-width:170px"><option value="">Semua kelas</option>${ks.map(k => `<option value="${k.id}" ${k.id === AKTIF ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select>` : '';
    if ($('#hKelas')) $('#hKelas').onchange = e => pilihKelas(e.target.value);
    return;
  }
  const m = ROLE === 'murid' ? muridById(ME.sid) : null;
  $('#hdr').innerHTML = '';
  $('#sub').textContent = [namaKelas(KID), m ? m.nama : ''].filter(Boolean).join(' · ');
  // Murid dipindah guru ke kelas lain: perlu kode kelas yang baru
  if (m && m.kelas && KID && m.kelas !== KID) { stopAll(); live = null; $('#nav').style.display = 'none'; viewGabung('Anda sudah dipindah ke kelas lain. Masukkan kode kelas yang baru.'); }
}
function pilihKelas(k) {
  AKTIF = k || ''; if (AKTIF) localStorage.setItem('takallum-kelas', AKTIF); else localStorage.removeItem('takallum-kelas');
  absenDraft = null; judul(); if (curTab) keTab(curTab);
}

// =================================================================
//                         MASUK & KELUAR
// =================================================================
function viewLanding() {
  $('#sub').textContent = 'Materi, kosakata, latihan, dan perkembangan belajar';
  say(`<h2>Assalamu'alaikum 👋</h2><div class="mu">Silakan pilih:</div>
    <button class="big2" id="lMurid">📖 Saya murid<small>Membaca materi, menghafal kosakata, dan latihan</small></button>
    <button class="big2 o" id="lGuru">🧑‍🏫 Saya guru<small>Mengisi materi, absensi, dan memantau perkembangan murid</small></button>`);
  $('#lMurid').onclick = () => viewGabung();
  $('#lGuru').onclick = viewLoginGuru;
}
function viewGabung(pesan) {
  say(`<h2>Masuk sebagai murid</h2>
    <div class="mu">Masukkan kode kelas dari guru (biasanya dikirim di grup WhatsApp).</div>
    ${pesan ? `<div style="color:var(--rd);margin-top:6px">${esc(pesan)}</div>` : ''}
    <label>Kode kelas</label><input id="gKode" autocomplete="off" autocapitalize="none" placeholder="kode kelas">
    <button class="w100" id="gOk" style="margin-top:10px">Lanjut</button>
    <button class="o w100" id="gBalik" style="margin-top:8px">Kembali</button>`);
  $('#gOk').onclick = async () => {
    const k = $('#gKode').value.trim(); if (!k) { toast('Isi kode kelas'); return; }
    $('#gOk').disabled = true; $('#gOk').textContent = 'Memeriksa…';
    if (!fb.auth.currentUser) {
      pendingKode = k;
      try { await fb.auth.signInAnonymously(); } catch (e) { pendingKode = null; viewGabung(e.code === 'auth/operation-not-allowed' ? 'Login murid belum diaktifkan (Anonymous sign-in di Firebase).' : errTeks(e)); }
    } else daftarKode(k);
  };
  $('#gBalik').onclick = () => fb.auth.currentUser ? keluar() : viewLanding();
}
function mulaiMurid(u) {
  ROLE = 'murid'; ME = { uid: u.uid };
  if (pendingKode) { const k = pendingKode; pendingKode = null; return daftarKode(k); }
  say('<div class="empty">Memuat…</div>');
  fb.db.collection('akses').doc(u.uid).get().then(async a => {
    if (!a.exists) return viewGabung();
    if (!(await cekKode(a.data().kode))) return viewGabung('Kode kelas sudah tidak berlaku. Masukkan kode yang baru.');
    if (!a.data().sid) return pilihNama();
    ME.sid = a.data().sid; jalankanMurid();
  }).catch(e => viewGabung(errTeks(e)));
}
async function cekKode(k) {
  if (!kodeOk(String(k || ''))) return false;
  try { const d = await fb.db.collection('kode').doc(k).get(); if (!d.exists) return false; KID = d.data().kid; return true; }
  catch (e) { return false; }
}
async function daftarKode(k) {
  if (!kodeOk(k)) return viewGabung('Kode kelas salah. Periksa lagi kodenya.');
  try {
    await fb.db.collection('akses').doc(fb.auth.currentUser.uid).set({ kode: k, sid: '', t: Date.now() });
    if (!(await cekKode(k))) return viewGabung('Kode kelas salah. Periksa lagi kodenya.');
    pilihNama();
  } catch (e) { viewGabung(e.code && e.code.includes('permission') ? 'Kode kelas salah. Periksa lagi kodenya.' : errTeks(e)); }
}
async function pilihNama() {
  say('<div class="empty">Memuat daftar nama…</div>');
  let list;
  try { list = (await fb.db.collection('murid').get()).docs.map(d => Object.assign({ id: d.id }, d.data())).filter(m => m.kelas === KID).sort((a, b) => a.nama.localeCompare(b.nama, 'id')); }
  catch (e) { return viewGabung('Kode kelas sudah tidak berlaku. Masukkan kode yang baru.'); }
  say(`<h2>Pilih nama Anda</h2>
    <input id="nCari" placeholder="cari nama…" autocomplete="off">
    <div class="namalist" id="nList">${list.map(m => `<button data-id="${m.id}" data-n="${esc(m.nama.toLowerCase())}">${esc(m.nama)}</button>`).join('') || '<div class="empty">Belum ada nama murid. Minta guru menambahkan nama Anda.</div>'}</div>
    <div class="mu" style="margin-top:10px">Nama tidak ada? Minta guru menambahkannya, lalu buka lagi aplikasi ini.</div>`);
  $('#nCari').oninput = e => { const q = e.target.value.toLowerCase(); $$('#nList button').forEach(b => b.style.display = b.dataset.n.includes(q) ? '' : 'none'); };
  $$('#nList button').forEach(b => b.onclick = async () => {
    const m = list.find(x => x.id === b.dataset.id);
    if (!confirm(`Anda adalah ${m.nama}?`)) return;
    try { await fb.db.collection('akses').doc(fb.auth.currentUser.uid).update({ sid: m.id, t: Date.now() }); ME.sid = m.id; jalankanMurid(); }
    catch (e) { toast(errTeks(e)); }
  });
}
function authErr(e) {
  const c = e && e.code;
  return ({
    'auth/invalid-email': 'Format email salah.', 'auth/user-not-found': 'Email belum terdaftar. Ketuk Daftar akun baru.',
    'auth/wrong-password': 'Password salah.', 'auth/invalid-credential': 'Email atau password salah.', 'auth/invalid-login-credentials': 'Email atau password salah.',
    'auth/email-already-in-use': 'Email sudah terdaftar. Ketuk Masuk.', 'auth/weak-password': 'Password minimal 6 karakter.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.', 'auth/network-request-failed': 'Tidak ada internet.',
    'auth/popup-blocked': 'Popup diblokir browser. Gunakan email & password.',
  })[c] || (e && e.message) || String(e);
}
function viewLoginGuru() {
  say(`<h2>Masuk sebagai guru</h2>
    <div class="mu">Gunakan email yang didaftarkan sebagai guru.</div>
    <div id="lMsg" style="color:var(--rd);margin-top:6px"></div>
    <label>Email</label><input id="em" type="email" autocomplete="email" autocapitalize="none">
    <label>Password</label><input id="pw" type="password" autocomplete="current-password" placeholder="minimal 6 karakter">
    <button id="lg" class="w100" style="margin-top:10px">Masuk</button>
    <div class="r" style="margin-top:8px"><button id="rg" class="o">Daftar akun baru</button><button id="fp" class="o">Lupa password</button></div>
    <div class="mu" style="text-align:center;margin:14px 0 6px">atau</div>
    <button id="gl" class="o w100">Masuk dengan Google</button>
    <button id="bk" class="o w100" style="margin-top:8px">Kembali</button>`);
  const msg = t => $('#lMsg').textContent = t, cred = () => [$('#em').value.trim(), $('#pw').value];
  const busy = on => ['#lg', '#rg', '#fp'].forEach(s => $(s).disabled = on);
  $('#lg').onclick = () => { const c = cred(); if (!c[0]) return msg('Isi email.'); busy(true); fb.auth.signInWithEmailAndPassword(c[0], c[1]).catch(e => { msg(authErr(e)); busy(false); }); };
  $('#rg').onclick = () => { const c = cred(); if (!c[0]) return msg('Isi email.'); busy(true); fb.auth.createUserWithEmailAndPassword(c[0], c[1]).catch(e => { msg(authErr(e)); busy(false); }); };
  $('#fp').onclick = () => { const c = cred(); if (!c[0]) return msg('Isi email dulu, lalu ketuk Lupa password.'); fb.auth.sendPasswordResetEmail(c[0]).then(() => msg('Link ganti password dikirim ke ' + c[0] + '. Cek email (juga folder Spam).')).catch(e => msg(authErr(e))); };
  $('#gl').onclick = () => {
    const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    fb.auth.signInWithPopup(p).catch(e => { if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) msg(authErr(e)); });
  };
  $('#bk').onclick = viewLanding;
}
async function cekGuru(u) {
  const email = (u.email || '').toLowerCase();
  if (!u.emailVerified) {
    say(`<h2>Verifikasi email</h2><div class="mu">Kami perlu memastikan email ${esc(u.email)} milik Anda. Ketuk <b>Kirim email verifikasi</b>, buka link di email (cek juga Spam), lalu ketuk <b>Sudah verifikasi</b>.</div>
      <div id="vMsg" class="mu" style="margin-top:6px"></div>
      <button class="w100" id="vKirim" style="margin-top:10px">Kirim email verifikasi</button>
      <button class="o w100" id="vSudah" style="margin-top:8px">Sudah verifikasi</button>
      <button class="o w100" id="vKeluar" style="margin-top:8px">Keluar</button>`);
    $('#vKirim').onclick = () => u.sendEmailVerification().then(() => $('#vMsg').textContent = 'Email verifikasi terkirim.').catch(e => $('#vMsg').textContent = authErr(e));
    $('#vSudah').onclick = () => u.reload().then(() => { const cu = fb.auth.currentUser; if (cu.emailVerified) cu.getIdToken(true).then(() => cekGuru(cu)); else $('#vMsg').textContent = 'Belum terverifikasi. Buka link di email dulu.'; });
    $('#vKeluar').onclick = keluar; return;
  }
  if (emailUtama().includes(email)) return mulaiGuru(u, true);
  say('<div class="empty">Memeriksa akun…</div>');
  try {
    const d = await fb.db.collection('config').doc('guru').get();
    if (d.exists && (d.data().emails || []).includes(email)) return mulaiGuru(u, false);
  } catch (e) { }
  say(`<h2>Bukan akun guru</h2><div class="mu">${esc(u.email)} tidak terdaftar sebagai guru. Minta guru utama menambahkan email ini di ⚙️ Atur → Guru lain. Murid silakan masuk lewat <b>Saya murid</b> dengan kode kelas.</div><button class="w100" id="x" style="margin-top:10px">Keluar</button>`);
  $('#x').onclick = keluar;
}
function keluar() {
  stopAll(); ROLE = null; ME = {}; live = null; KID = ''; $('#hdr').innerHTML = '';
  MURID = []; MATERI = []; KATA = []; ABSEN = []; NILAI = []; HASIL = []; PROG = {}; KELAS = [];
  $('#nav').style.display = 'none'; tutupSheet();
  fb.auth.signOut();
}

// ---------- langganan data ----------
function langganan(putus) {
  const db = fb.db, ambil = s => s.docs.map(d => Object.assign({ id: d.id }, d.data()));
  unsub.push(db.collection('config').doc('umum').onSnapshot(d => { CONF = d.exists ? d.data() : {}; }, () => { }));
  unsub.push(db.collection('kelas').onSnapshot(s => {
    KELAS = ambil(s);
    if (ROLE === 'guru' && !s.docs.length && !(s.metadata && s.metadata.fromCache)) migrasiKelas();
    judul(); segarkan();
  }, putus));
  unsub.push(db.collection('murid').onSnapshot(s => { MURID = ambil(s); judul(); segarkan(); }, putus));
  unsub.push(db.collection('materi').onSnapshot(s => { MATERI = ambil(s); segarkan(); }, putus));
  unsub.push(db.collection('kata').onSnapshot(s => { KATA = ambil(s); segarkan(); }, putus));
  unsub.push(db.collection('absen').onSnapshot(s => { ABSEN = ambil(s); segarkan(); }, putus));
}
// Data versi pertama (satu kelas) dipindahkan ke "kelas pertama"; kode kelas lama tetap berlaku
let migrasiJalan = false;
async function migrasiKelas() {
  if (migrasiJalan) return; migrasiJalan = true;
  try {
    const db = fb.db, now = Date.now(), kref = db.collection('kelas').doc(), kid = kref.id;
    let kode = '', nama = '';
    try { const d = await db.collection('config').doc('rahasia').get(); kode = d.exists ? d.data().kode || '' : ''; } catch (e) { }
    try { const d = await db.collection('config').doc('umum').get(); nama = d.exists ? d.data().kelas || '' : ''; } catch (e) { }
    const [ms, mt, ab] = await Promise.all(['murid', 'materi', 'absen'].map(c => db.collection(c).get()));
    const ops = [b => b.set(kref, { nama: nama || 'Kelas 1', urut: 1, t: now })];
    if (kodeOk(kode)) ops.push(b => b.set(db.collection('kode').doc(kode), { kid }));
    ms.docs.forEach(d => { if (!d.data().kelas) ops.push(b => b.update(d.ref || db.collection('murid').doc(d.id), { kelas: kid })); });
    mt.docs.forEach(d => { if (!d.data().kelas) ops.push(b => b.update(d.ref || db.collection('materi').doc(d.id), { kelas: [kid] })); });
    ab.docs.forEach(d => { const a = d.data(); if (a.kelas) return; ops.push(b => b.set(db.collection('absen').doc(kid + '_' + d.id), Object.assign({}, a, { kelas: kid, tgl: d.id }))); ops.push(b => b.delete(d.ref || db.collection('absen').doc(d.id))); });
    for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach(f => f(b)); await b.commit(); }
  } catch (e) { migrasiJalan = false; toast('Gagal menyiapkan kelas: ' + errTeks(e)); }
}
function mulaiGuru(u, admin) {
  ROLE = 'guru'; ME = { uid: u.uid, email: (u.email || '').toLowerCase(), admin };
  stopAll();
  const db = fb.db, ambil = s => s.docs.map(d => Object.assign({ id: d.id }, d.data()));
  const putus = e => toast(errTeks(e));
  langganan(putus);
  unsub.push(db.collection('nilai').onSnapshot(s => { NILAI = ambil(s); segarkan(); }, putus));
  unsub.push(db.collection('hasil').orderBy('t', 'desc').limit(3000).onSnapshot(s => { HASIL = ambil(s); segarkan(); }, putus));
  unsub.push(db.collection('progres').onSnapshot(s => { PROG = {}; s.docs.forEach(d => PROG[d.id] = d.data()); segarkan(); }, putus));
  pasangNav([
    { id: 'materi', i: '📖', n: 'Materi', f: viewMateri },
    { id: 'kamus', i: '🔤', n: 'Kamus', f: viewKamus },
    { id: 'absen', i: '✅', n: 'Absensi', f: viewAbsen },
    { id: 'murid', i: '👥', n: 'Murid', f: viewMuridList },
    { id: 'atur', i: '⚙️', n: 'Atur', f: viewAtur },
  ]);
  keTab('materi');
}
async function jalankanMurid() {
  stopAll();
  const db = fb.db, ambil = s => s.docs.map(d => Object.assign({ id: d.id }, d.data()));
  // Ambil data kelas & murid dulu untuk memeriksa langganan
  const cekLangganan = async () => {
    try {
      const [k, m, c] = await Promise.all([db.collection('kelas').doc(KID).get(), db.collection('murid').doc(ME.sid).get(), db.collection('config').doc('umum').get().catch(() => null)]);
      if (k.exists) KELAS = KELAS.filter(x => x.id !== k.id).concat([Object.assign({ id: k.id }, k.data())]);
      if (m.exists) MURID = MURID.filter(x => x.id !== m.id).concat([Object.assign({ id: m.id }, m.data())]);
      if (c && c.exists) CONF = c.data();
    } catch (e) { }
    const mm = muridById(ME.sid);
    return mm && !statusBayar(mm).boleh ? mm : null;
  };
  const terkunci = await cekLangganan();
  if (terkunci) return viewKunci(terkunci);
  const putus = async e => {
    stopAll(); $('#nav').style.display = 'none';
    if (e && e.code && e.code.includes('permission')) { const t = await cekLangganan(); if (t) return viewKunci(t); }
    viewGabung(e && e.code && e.code.includes('permission') ? 'Kode kelas sudah diganti. Masukkan kode yang baru.' : errTeks(e));
  };
  langganan(putus);
  unsub.push(db.collection('nilai').where('sid', '==', ME.sid).onSnapshot(s => { NILAI = ambil(s); segarkan(); }, putus));
  unsub.push(db.collection('hasil').where('sid', '==', ME.sid).onSnapshot(s => { HASIL = ambil(s); segarkan(); }, putus));
  unsub.push(db.collection('progres').doc(ME.sid).onSnapshot(d => { PROG = d.exists ? { [ME.sid]: d.data() } : {}; segarkan(); }, putus));
  pasangNav([
    { id: 'materi', i: '📖', n: 'Materi', f: viewMateri },
    { id: 'kamus', i: '🔤', n: 'Kamus', f: viewKamus },
    { id: 'latihan', i: '✏️', n: 'Latihan', f: () => viewLatihanAwal() },
    { id: 'progres', i: '📈', n: 'Progres', f: viewProgresSaya },
  ]);
  keTab('materi');
}

// =================================================================
//                              MATERI
// =================================================================
function viewMateri() {
  live = viewMateri;
  const list = materiTampil(), semuaK = ROLE === 'guru' && !AKTIF && KELAS.length > 1;
  // Guru: beri tahu bila ada materi yang tidak tampil karena pilihan kelas, atau materi tanpa kelas
  const tersembunyi = ROLE === 'guru' && AKTIF ? MATERI.length - list.length : 0;
  const tanpaKelas = ROLE === 'guru' ? MATERI.filter(m => !(m.kelas || []).some(k => kelasById(k))).length : 0;
  say(`${pengingatBayarHtml()}${ROLE === 'guru' ? `<button class="w100" id="mFoto">📄 Tambah materi dari PDF / foto</button>
      <button class="o w100" id="mBaru" style="margin:8px 0 12px">✍️ Tulis materi sendiri</button>
      ${tersembunyi ? `<div class="c" style="border-color:var(--wn)"><div class="mu">Menampilkan materi <b>${esc(namaKelas(AKTIF))}</b> saja. ${tersembunyi} materi lain ada di kelas lain${tanpaKelas ? ' atau belum punya kelas' : ''}.</div><button class="o sm" id="mSemua" style="margin-top:6px">Tampilkan semua kelas</button></div>` : ''}
      ${!tersembunyi && tanpaKelas && KELAS.length ? `<div class="c" style="border-color:var(--wn)"><div class="mu">⚠️ ${tanpaKelas} materi belum punya kelas, sehingga <b>belum terlihat oleh murid</b>. Buka materinya → ✏️ Ubah → pilih kelas.</div></div>` : ''}` : ''}
    ${ROLE === 'guru' && list.length > 1 ? '<div class="mu" style="margin:0 2px 6px">Geser <b>⠿</b> ke atas/bawah untuk mengubah urutan materi.</div>' : ''}
    <div class="c" id="mList">${list.map(m => {
      const n = kataMateri(m.id).length;
      return `<div class="row" data-id="${m.id}"><div class="g"><b dir="auto">${esc(m.judul || 'Tanpa judul')}</b><div class="mu">${m.urut != null ? `Bab ${esc(m.urut)} · ` : ''}${n} kosakata${soalMateri(m).length ? ` · ${soalMateri(m).length} soal` : ''}${ROLE === 'guru' && (semuaK || !(m.kelas || []).some(k => kelasById(k))) ? ' · ' + esc((m.kelas || []).map(namaKelas).filter(Boolean).join(', ') || '⚠️ belum ada kelas') : ''}</div></div>${ROLE === 'guru' && list.length > 1 ? '<span class="geser" title="Geser untuk mengubah urutan" aria-label="Geser untuk mengubah urutan">⠿</span>' : '<span class="mu">›</span>'}</div>`;
    }).join('') || `<div class="empty">${ROLE === 'guru' ? 'Belum ada materi. Ketuk <b>📄 Tambah materi dari PDF / foto</b>.' : 'Guru belum menambahkan materi.'}</div>`}</div>`);
  $$('#app .row[data-id]').forEach(r => r.onclick = e => { if (!e.target.closest('.geser')) viewMateriDetail(r.dataset.id); });
  if (ROLE === 'guru') pasangGeser($('#mList'), simpanUrutMateri);
  if (ROLE === 'guru') { $('#mFoto').onclick = () => viewImpor(); $('#mBaru').onclick = () => editMateri(null); if ($('#mSemua')) $('#mSemua').onclick = () => pilihKelas(''); }
}
// Geser baris (sentuh atau tetikus) lewat pegangan ⠿ untuk mengubah urutan
function pasangGeser(box, selesai) {
  if (!box) return;
  box.querySelectorAll('.row .geser').forEach(h => {
    h.onpointerdown = e => {
      if (e.button > 0) return;
      e.preventDefault();
      const row = h.closest('.row'), awal = [...box.querySelectorAll('.row[data-id]')].map(r => r.dataset.id);
      const pegang = e.clientY - row.getBoundingClientRect().top;
      let y = e.clientY, gulir = 0, raf = 0;
      row.classList.add('drag'); h.setPointerCapture(e.pointerId);
      const atur = () => {
        row.style.transform = '';
        const asal = row.getBoundingClientRect().top;
        row.style.transform = `translateY(${y - pegang - asal}px)`;
        const tengah = y - pegang + row.offsetHeight / 2;
        const sb = row.previousElementSibling, ss = row.nextElementSibling;
        if (sb && sb.matches('.row[data-id]') && tengah < sb.getBoundingClientRect().top + sb.offsetHeight / 2) { box.insertBefore(row, sb); atur(); }
        else if (ss && ss.matches('.row[data-id]') && tengah > ss.getBoundingClientRect().top + ss.offsetHeight / 2) { box.insertBefore(ss, row); atur(); }
      };
      const putar = () => { if (gulir) { window.scrollBy(0, gulir); atur(); } raf = requestAnimationFrame(putar); };
      raf = requestAnimationFrame(putar);
      h.onpointermove = ev => {
        y = ev.clientY; const tepi = 70;
        gulir = y < tepi ? -8 : y > window.innerHeight - tepi - 64 ? 8 : 0;
        atur();
      };
      h.onpointerup = h.onpointercancel = () => {
        cancelAnimationFrame(raf); h.onpointermove = h.onpointerup = h.onpointercancel = null;
        row.classList.remove('drag'); row.style.transform = '';
        const akhir = [...box.querySelectorAll('.row[data-id]')].map(r => r.dataset.id);
        if (akhir.join() !== awal.join()) selesai(akhir);
      };
    };
  });
}
// Simpan urutan baru. Bila hanya sebagian materi tampil (satu kelas), materi lain tetap di posisinya.
async function simpanUrutMateri(ids) {
  const semua = urutMateri().map(m => m.id), tampil = new Set(ids);
  const posisi = semua.map((id, i) => tampil.has(id) ? i : -1).filter(i => i >= 0);
  posisi.forEach((p, j) => { semua[p] = ids[j]; });
  const ubah = [];
  semua.forEach((id, i) => { const m = MATERI.find(x => x.id === id); if (m && m.urut !== i + 1) { m.urut = i + 1; ubah.push(m); } });
  if (!ubah.length) return;
  viewMateri();
  try {
    for (let i = 0; i < ubah.length; i += 400) { const b = fb.db.batch(); ubah.slice(i, i + 400).forEach(m => b.update(fb.db.collection('materi').doc(m.id), { urut: m.urut })); await b.commit(); }
    toast('Urutan materi tersimpan');
  } catch (e) { toast(errTeks(e)); }
}
function viewMateriDetail(id) {
  live = () => viewMateriDetail(id);
  const m = MATERI.find(x => x.id === id);
  // Materi baru mungkin belum sampai dari database: tunggu sebentar
  if (!m) { say('<button class="o sm" id="back">‹ Daftar materi</button><div class="empty">Memuat materi…</div>'); $('#back').onclick = () => { live = viewMateri; viewMateri(); }; return; }
  const kata = kataMateri(id), soal = soalMateri(m);
  say(`<button class="o sm" id="back">‹ Daftar materi</button>
    ${m.urut != null ? `<div class="mu" style="margin-top:10px">Bab ${esc(m.urut)}</div>` : ''}
    <h2 dir="auto" style="margin-top:${m.urut != null ? 0 : 10}px">${esc(m.judul || 'Tanpa judul')}</h2>
    ${ROLE === 'guru' ? `<div class="r" style="margin-bottom:10px"><button class="o sm" id="mEdit">✏️ Ubah</button><button class="o sm" id="mTambah">📄 Tambah dari PDF / foto</button></div>` : ''}
    <div class="mu" style="margin-bottom:4px">🔊 Ketuk teks Arab untuk mendengar pengucapannya.</div>
    <div class="c isi">${renderIsi(m.isi)}</div>${infoSuaraHtml()}
    ${videoMateri(m).length || ROLE === 'guru' ? `<div class="c"><h2>🎬 Video (${videoMateri(m).length})</h2>
      <div id="mVid">${videoMateri(m).map(videoHtml).join('') || '<div class="mu">Belum ada video untuk materi ini.</div>'}</div>
      ${ROLE === 'guru' ? '<div id="mVidForm"></div><button class="o w100" id="mVidBaru" style="margin-top:8px">+ Tambah video (link YouTube)</button>' : ''}</div>` : ''}
    ${soal.length || ROLE === 'guru' ? `<div class="c"><h2>🧠 Latihan pemahaman (${soal.length} soal)</h2>
      ${soal.length ? '<button class="w100" id="mPaham">Mulai latihan pemahaman</button>' : '<div class="mu">Belum ada soal. Soal dibuat otomatis saat materi ditambahkan dari PDF, atau tambahkan sendiri.</div>'}
      ${ROLE === 'guru' ? '<button class="o w100" id="mSoal" style="margin-top:8px">✏️ Kelola soal</button>' : ''}</div>` : ''}
    <div class="c"><h2>📚 Kamus bab ini (${kata.length})</h2>
      ${kata.length >= 4 ? `<button class="w100" id="mLat" style="margin-bottom:8px">✏️ Latihan kosakata materi ini</button>` : ''}
      <div id="mKata">${daftarKataHtml(kata, ROLE === 'murid' ? ME.sid : null)}</div></div>`);
  $('#back').onclick = () => { live = viewMateri; viewMateri(); };
  pasangKlikKata('#mKata');
  if ($('#mPaham')) $('#mPaham').onclick = () => mulaiPaham('m:' + id, true);
  if ($('#mSoal')) $('#mSoal').onclick = () => viewKelolaSoal(id);
  if ($('#mLat')) $('#mLat').onclick = () => { if (ROLE === 'murid') { curTab = 'latihan'; $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === 'latihan')); } viewLatihanAwal({ sumber: 'm:' + id }); };
  if (ROLE === 'guru') {
    $('#mEdit').onclick = () => editMateri(m); $('#mTambah').onclick = () => viewImpor(id);
    $('#mVidBaru').onclick = () => formVideo(id, null);
    $$('#mVid [data-ve]').forEach(b => b.onclick = () => formVideo(id, videoMateri(m).find(v => v.id === b.dataset.ve)));
    $$('#mVid [data-vh]').forEach(b => b.onclick = () => hapusVideo(id, b.dataset.vh));
  }
}
function editMateri(m) {
  live = null;
  say(`<h2>${m ? 'Ubah materi' : 'Materi baru'}</h2>
    <label>Judul</label><input id="eJudul" dir="auto" value="${esc(m ? m.judul : '')}">
    <label>Untuk kelas</label><div class="chips" id="eKelas">${urutKelas().map(k => `<button type="button" data-k="${k.id}" class="${(m ? m.kelas || [] : AKTIF ? [AKTIF] : KELAS.map(x => x.id)).includes(k.id) ? 'on' : ''}">${esc(k.nama)}</button>`).join('')}</div>
    <label>Nomor bab (untuk urutan, boleh kosong)</label><input id="eUrut" type="number" inputmode="numeric" value="${esc(m && m.urut != null ? m.urut : '')}">
    <label>Isi materi</label><textarea id="eIsi" dir="auto" style="min-height:260px">${esc(m ? m.isi : '')}</textarea>
    <div class="mu">Tanda: <b># </b>judul bagian · <b>- </b>butir daftar · <b>&gt; </b>terjemahan · <b>**tebal**</b></div>
    <button class="o w100" id="ePrev" style="margin-top:8px">👁️ Lihat tampilan</button>
    <div id="ePrevBox"></div>
    <button class="w100" id="eSimpan" style="margin-top:10px">Simpan</button>
    ${m ? '<button class="d w100" id="eHapus" style="margin-top:8px">Hapus materi</button>' : ''}
    <button class="o w100" id="eBatal" style="margin-top:8px">Batal</button>`);
  $$('#eKelas button').forEach(b => b.onclick = () => b.classList.toggle('on'));
  $('#ePrev').onclick = () => $('#ePrevBox').innerHTML = `<div class="c isi" style="margin-top:8px">${renderIsi($('#eIsi').value)}</div>`;
  $('#eBatal').onclick = () => m ? viewMateriDetail(m.id) : viewMateri();
  $('#eSimpan').onclick = async () => {
    const judulM = $('#eJudul').value.trim(), u = $('#eUrut').value.trim();
    if (!judulM) return toast('Isi judul');
    const kelas = $$('#eKelas button.on').map(b => b.dataset.k);
    if (!kelas.length) return toast('Pilih minimal satu kelas');
    const data = { judul: judulM, isi: $('#eIsi').value, urut: u === '' ? null : Number(u), kelas, tu: Date.now() };
    try {
      if (m) { await fb.db.collection('materi').doc(m.id).update(data); viewMateriDetail(m.id); }
      else { const r = await fb.db.collection('materi').add(Object.assign(data, { t: Date.now() })); viewMateriDetail(r.id); }
      toast('Tersimpan');
    } catch (e) { toast(errTeks(e)); }
  };
  if (m) $('#eHapus').onclick = async () => {
    if (!confirm(`Hapus materi "${m.judul}"? Kosakatanya tetap ada di kamus.`)) return;
    try { await fb.db.collection('materi').doc(m.id).delete(); toast('Materi dihapus'); viewMateri(); } catch (e) { toast(errTeks(e)); }
  };
}

// ---------- materi dari PDF / foto (lewat Claude) ----------
// IMPOR = { bab: [{ nomor, judul, isi, soal: [...], kata: [...], tujuan, pakai, tersimpan }], lanjut, mid, simpan: Set }
let IMPOR = null;
// Jawaban Claude → daftar bab. Format lama (satu materi tanpa "bab") tetap terbaca.
function babDariJawaban(j) {
  const daftar = Array.isArray(j.bab) ? j.bab : [j], out = [];
  for (const b of daftar) {
    if (!b || typeof b !== 'object') continue;
    const seen = new Set(), kata = [];
    for (const r of Array.isArray(b.kosakata) ? b.kosakata : []) {
      const w = rapikanKata(r); if (!w.kata || seen.has(w.id)) continue; seen.add(w.id);
      w.ada = cariSama(w, KATA) || null; w.pilih = !w.ada; kata.push(w);
    }
    const soal = (Array.isArray(b.latihan) ? b.latihan : Array.isArray(b.soal) ? b.soal : []).map(rapikanSoal).filter(Boolean).map(x => Object.assign(x, { pilih: true }));
    const isi = String(b.materi ?? b.isi ?? '').trim(), judul = String(b.judul || '').trim(), n = parseInt(b.nomor, 10);
    if (!isi && !kata.length && !soal.length) continue;
    out.push({ nomor: n > 0 ? n : null, judul, isi, soal, kata, tujuan: '', pakai: true });
  }
  return out;
}
function viewImpor(midTujuan, lanjutan) {
  live = null;
  lanjutan = !!(lanjutan && IMPOR);
  say(`<button class="o sm" id="back">‹ Kembali</button>
    <h2 style="margin-top:10px">${lanjutan ? '📄 Tempel bab berikutnya' : '📄 Materi dari PDF / foto'}</h2>
    ${lanjutan ? `<div class="c"><div class="mu">Sudah terbaca <b>${IMPOR.bab.length} bab</b>. Di Claude (percakapan yang sama), kirim pesan <b>lanjutkan</b>, lalu salin seluruh jawabannya dan tempel di bawah.</div>
      <button class="sm" id="iSalinL" style="margin-top:6px">📋 Salin "lanjutkan"</button></div>` : `<div class="c">
      <div class="step"><b>1</b><div class="g">Salin perintah untuk Claude.<br><button class="sm" id="iSalin" style="margin-top:6px">📋 Salin perintah</button></div></div>
      <div class="step"><b>2</b><div class="g">Buka aplikasi Claude, <b>tempel</b> perintah itu, <b>lampirkan file PDF</b> materi (ketuk ＋ / 📎; boleh juga foto halaman materi), lalu kirim.<br><a class="btn o sm" href="https://claude.ai/new" target="_blank" rel="noopener" style="margin-top:6px">Buka Claude ↗</a></div></div>
      <div class="step"><b>3</b><div class="g">Claude memisahkan materi per bab, lengkap dengan <b>latihan soal</b> dan <b>kosakata</b> tiap bab. Setelah selesai menjawab, salin <b>seluruh</b> jawabannya (tombol salin di bawah jawaban), lalu tempel di sini.</div></div>
      <div class="mu">PDF tebal? Claude akan mengerjakan beberapa bab dulu. Setelah memeriksa, ketuk <b>+ Tempel bab berikutnya</b> untuk menambah bab lainnya.</div></div>`}
    <div class="c">
      <textarea id="iTeks" placeholder="Tempel jawaban Claude di sini…" style="min-height:140px"></textarea>
      <div id="iMsg" style="color:var(--rd);font-size:13px;margin-top:6px"></div>
      <button class="w100" id="iCek" style="margin-top:8px">Periksa hasil</button>
    </div>
    ${lanjutan ? '' : `<details><summary>Lihat isi perintah</summary><pre style="white-space:pre-wrap;font-size:12px" class="mu">${esc(PROMPT_FOTO)}</pre></details>`}`);
  $('#back').onclick = () => lanjutan ? viewImporCek() : midTujuan ? viewMateriDetail(midTujuan) : viewMateri();
  if ($('#iSalin')) $('#iSalin').onclick = async () => toast(await salin(PROMPT_FOTO) ? 'Perintah tersalin. Tempel di Claude.' : 'Gagal menyalin. Buka "Lihat isi perintah" lalu salin manual.');
  if ($('#iSalinL')) $('#iSalinL').onclick = async () => toast(await salin('lanjutkan') ? 'Tersalin. Tempel di Claude.' : 'Gagal menyalin.');
  $('#iCek').onclick = () => {
    const t = $('#iTeks').value; let j;
    try { const a = t.indexOf('{'), b = t.lastIndexOf('}'); j = JSON.parse(t.slice(a, b + 1)); }
    catch (e) { $('#iMsg').innerHTML = 'Jawaban tidak terbaca. Pastikan menyalin <b>seluruh</b> jawaban Claude (termasuk tanda { di awal dan } di akhir). Bila jawaban Claude terpotong karena PDF terlalu panjang, minta Claude: <i>"kerjakan 2 bab pertama saja dulu"</i>.'; return; }
    const bab = babDariJawaban(j);
    if (!bab.length) { $('#iMsg').textContent = 'Tidak ada materi, soal, atau kosakata yang terbaca dari jawaban ini.'; return; }
    if (lanjutan) { IMPOR.bab.push(...bab); IMPOR.lanjut = j.lanjut === true; }
    else {
      IMPOR = { bab, lanjut: j.lanjut === true, mid: midTujuan || '', simpan: new Set() };
      if (midTujuan && bab.length === 1) bab[0].tujuan = midTujuan;
    }
    viewImporCek();
  };
}
// Gambar ulang halaman periksa tanpa menutup bagian yang sedang dibuka
function gambarUlangImpor() {
  const buka = $$('#app details').map(d => d.open), y = window.scrollY;
  viewImporCek();
  $$('#app details').forEach((d, i) => { if (buka[i]) d.open = true; });
  window.scrollTo(0, y);
}
function viewImporCek() {
  live = null;
  const I = IMPOR, sebelum = new Set();
  const kelasTeks = esc(AKTIF ? namaKelas(AKTIF) : KELAS.map(k => k.nama).join(', '));
  const babHtml = I.bab.map((b, bi) => {
    if (b.tersimpan) return `<div class="c"><b dir="auto">${b.nomor ? 'Bab ' + b.nomor + ': ' : ''}${esc(b.judul || 'Tanpa judul')}</b> <span class="tag ok">✓ tersimpan</span></div>`;
    // Kata yang juga muncul di bab sebelumnya (dalam impor ini) cukup disimpan sekali
    b.kata.forEach(w => { w.sebelum = !w.ada && (sebelum.has(w.id) || I.simpan.has(w.id)); });
    if (b.pakai) b.kata.forEach(w => { if (!w.ada && w.pilih) sebelum.add(w.id); });
    const baru = b.kata.filter(w => !w.ada && !w.sebelum).length;
    return `<div class="c">
      <div class="ck" style="border:0;padding-top:0"><input type="checkbox" class="bPakai" data-b="${bi}" ${b.pakai ? 'checked' : ''} aria-label="Simpan bab ini"><div class="g"><b dir="auto">${b.nomor ? 'Bab ' + b.nomor + ': ' : ''}${esc(b.judul || 'Tanpa judul')}</b><div class="mu">${b.soal.length} soal · ${b.kata.length} kosakata (${baru} baru)</div></div></div>
      <div class="bIsi" data-b="${bi}" style="${b.pakai ? '' : 'display:none'}">
        <label>Simpan ke</label><select class="bTuju" data-b="${bi}"><option value="">Bab baru</option>${materiTampil().map(m => `<option value="${m.id}" ${m.id === b.tujuan ? 'selected' : ''}>Tambahkan ke: ${esc(labelBab(m))}</option>`).join('')}</select>
        <div class="bBaru" data-b="${bi}" style="${b.tujuan ? 'display:none' : ''}"><div class="r">
          <div class="f0" style="width:28%"><label>Bab ke-</label><input class="bNo" data-b="${bi}" type="number" inputmode="numeric" value="${esc(b.nomor ?? '')}"></div>
          <div><label>Judul</label><input class="bJudul" data-b="${bi}" dir="auto" value="${esc(b.judul)}"></div></div></div>
        <details style="margin-top:10px"><summary>📖 Materi</summary>
          <textarea class="bTeks" data-b="${bi}" dir="auto" style="min-height:160px;margin-top:6px">${esc(b.isi)}</textarea>
          <div class="prev isi bPrev" data-b="${bi}" style="margin-top:6px">${renderIsi(b.isi)}</div></details>
        <details style="margin-top:6px"><summary>🧠 Latihan (${b.soal.length} soal)</summary>
          <div class="mu" style="margin:6px 0">Ketuk soal untuk memeriksa atau mengubah. Hilangkan centang untuk tidak memakainya.</div>
          ${b.soal.map((x, si) => `<div class="ck"><input type="checkbox" class="sPilih" data-b="${bi}" data-s="${si}" ${x.pilih ? 'checked' : ''} aria-label="pilih soal"><div class="g sUbah" data-b="${bi}" data-s="${si}">${ringkasSoalHtml(x, si)}</div></div>`).join('') || '<div class="empty">Tidak ada soal.</div>'}
          <button class="o sm sBaru" data-b="${bi}" style="margin-top:6px">+ Tambah soal</button></details>
        <details style="margin-top:6px"><summary>📚 Kosakata (${b.kata.length})</summary>
          <div class="mu" style="margin:6px 0">Kata yang sudah ada di kamus tidak dimasukkan lagi, hanya ditautkan ke bab ini. Ketuk kata untuk memeriksa atau mengubah.</div>
          ${b.kata.map((w, i) => `<div class="ck"><input type="checkbox" class="kPilih" data-b="${bi}" data-i="${i}" ${w.pilih || w.ada ? 'checked' : ''} ${w.ada ? 'disabled' : ''} aria-label="pilih"><div class="g kUbah" data-b="${bi}" data-i="${i}"><span class="ar">${esc(tampilKata(w))}</span> <span class="tag ${w.jenis}">${JENIS[w.jenis]}</span>${w.ada ? ' <span class="tag">sudah ada</span>' : w.sebelum ? ' <span class="tag">ada di bab sebelumnya</span>' : ''}<div class="mu">${esc(w.arti)}${w.lain ? ` · ${lainLabel(w)}: <span class="ar" style="font-size:18px">${esc(w.lain)}</span>` : ''}</div></div></div>`).join('') || '<div class="empty">Tidak ada kosakata.</div>'}</details>
      </div></div>`;
  }).join('');
  const sisa = I.bab.filter(b => !b.tersimpan).length;
  say(`<button class="o sm" id="back">‹ Kembali</button>
    <h2 style="margin-top:10px">Periksa sebelum disimpan</h2>
    <div class="mu" style="margin-bottom:8px">${I.bab.length} bab terbaca. Bab baru untuk kelas: <b>${kelasTeks}</b> (bisa diubah lewat ✏️ Ubah setelah disimpan). Hilangkan centang di samping judul untuk tidak menyimpan bab itu.</div>
    ${I.lanjut ? '<div class="c" style="border-color:var(--wn)"><div class="mu">⏳ Claude menandai masih ada <b>bab berikutnya</b>. Ketuk <b>+ Tempel bab berikutnya</b> di bawah.</div></div>' : ''}
    ${babHtml}
    <button class="o w100" id="pLanjut" style="margin-bottom:8px">+ Tempel bab berikutnya dari Claude</button>
    ${sisa ? '<button class="w100" id="pSimpan">💾 Simpan materi, latihan & kosakata</button>' : '<button class="w100" id="pSelesai">Selesai</button>'}
    <div class="mu" style="margin-top:6px">Hasil dari Claude bisa keliru. Periksa harakat, arti, dan kunci jawaban sebelum menyimpan.</div>`);
  const B = el => I.bab[+el.dataset.b];
  $('#back').onclick = () => { if (I.bab.some(b => b.tersimpan) || confirm('Kembali? Hasil yang belum disimpan akan hilang.')) { IMPOR = null; I.mid ? viewMateriDetail(I.mid) : viewMateri(); } };
  $('#pLanjut').onclick = () => viewImpor(I.mid, true);
  if ($('#pSelesai')) $('#pSelesai').onclick = () => { IMPOR = null; viewMateri(); };
  $$('.bPakai').forEach(c => c.onchange = () => { B(c).pakai = c.checked; gambarUlangImpor(); });
  $$('.bTuju').forEach(c => c.onchange = () => { B(c).tujuan = c.value; $(`.bBaru[data-b="${c.dataset.b}"]`).style.display = c.value ? 'none' : ''; });
  $$('.bNo').forEach(c => c.oninput = () => { const n = parseInt(c.value, 10); B(c).nomor = n > 0 ? n : null; });
  $$('.bJudul').forEach(c => c.oninput = () => { B(c).judul = c.value; });
  $$('.bTeks').forEach(c => c.oninput = () => { B(c).isi = c.value; $(`.bPrev[data-b="${c.dataset.b}"]`).innerHTML = renderIsi(c.value); });
  $$('.sPilih').forEach(c => c.onchange = () => { B(c).soal[+c.dataset.s].pilih = c.checked; });
  $$('.sUbah').forEach(g => g.onclick = () => {
    const b = B(g), si = +g.dataset.s;
    formSoal(b.soal[si], ns => { b.soal[si] = Object.assign(ns, { pilih: true }); tutupSheet(); gambarUlangImpor(); }, () => { b.soal.splice(si, 1); tutupSheet(); gambarUlangImpor(); });
  });
  $$('.sBaru').forEach(t => t.onclick = () => { const b = B(t); formSoal(null, ns => { b.soal.push(Object.assign(ns, { pilih: true })); tutupSheet(); gambarUlangImpor(); }); });
  $$('.kPilih').forEach(c => c.onchange = () => { B(c).kata[+c.dataset.i].pilih = c.checked; });
  $$('.kUbah').forEach(g => g.onclick = () => {
    const b = B(g), i = +g.dataset.i, w = b.kata[i];
    if (w.ada) return toast('Kata ini sudah ada di kamus. Ubah lewat menu Kamus.');
    formKata(w, nw => { nw.ada = cariSama(nw, KATA) || null; nw.pilih = !nw.ada; b.kata[i] = nw; tutupSheet(); gambarUlangImpor(); }, () => { b.kata.splice(i, 1); tutupSheet(); gambarUlangImpor(); });
  });
  if ($('#pSimpan')) $('#pSimpan').onclick = async () => {
    const dipakai = I.bab.filter(b => b.pakai && !b.tersimpan), btn = $('#pSimpan');
    if (!dipakai.length) return toast('Pilih minimal satu bab');
    if (dipakai.some(b => !b.tujuan && !b.judul.trim())) return toast('Isi judul setiap bab baru');
    if (!KELAS.length) return toast('Buat kelas dulu di ⚙️ Atur');
    btn.disabled = true; btn.textContent = 'Menyimpan…';
    const db = fb.db, ref = id => db.collection('kata').doc(id);
    let urutMax = Math.max(0, ...MATERI.map(m => Number(m.urut) || 0)), akhir = '', jumlah = 0;
    try {
      for (const b of dipakai) {
        const now = Date.now(), soal = b.soal.filter(x => x.pilih).map(({ pilih, ...x }) => x);
        let mid = b.tujuan;
        if (mid) {
          const m = MATERI.find(x => x.id === mid);
          await db.collection('materi').doc(mid).update({ isi: [m && m.isi, b.isi].filter(Boolean).join('\n\n'), soal: [...soalMateri(m), ...soal], tu: now });
        } else {
          const urut = b.nomor || urutMax + 1; urutMax = Math.max(urutMax, urut);
          const r = await db.collection('materi').add({ judul: b.judul.trim(), isi: b.isi, soal, urut, kelas: AKTIF ? [AKTIF] : KELAS.map(k => k.id), t: now, tu: now });
          mid = r.id;
        }
        const ops = [];
        for (const w of b.kata) {
          if (w.ada) ops.push([ref(w.ada.id), { m: firebase.firestore.FieldValue.arrayUnion(mid) }, true]);
          else if (w.pilih) {
            if (I.simpan.has(w.id)) ops.push([ref(w.id), { m: firebase.firestore.FieldValue.arrayUnion(mid) }, true]);
            else { const { ada, pilih, sebelum, ...d } = w; ops.push([ref(w.id), Object.assign(d, { m: [mid], t: now }), false]); }
          }
        }
        for (let i = 0; i < ops.length; i += 400) {
          const bt = db.batch();
          ops.slice(i, i + 400).forEach(([r, d, upd]) => upd ? bt.update(r, d) : bt.set(r, d));
          await bt.commit();
        }
        b.kata.forEach(w => { if (!w.ada && w.pilih) I.simpan.add(w.id); });
        b.tersimpan = true; akhir = mid; jumlah++;
      }
      toast(`${jumlah} bab tersimpan`);
      if (I.bab.every(b => b.tersimpan || !b.pakai)) { IMPOR = null; jumlah === 1 && dipakai.length === 1 && I.bab.length === 1 ? viewMateriDetail(akhir) : viewMateri(); }
      else gambarUlangImpor();
    } catch (e) {
      toast(errTeks(e) + (jumlah ? ` (${jumlah} bab sudah tersimpan)` : ''));
      gambarUlangImpor();
    }
  };
}
// Formulir satu soal (dipakai saat memeriksa hasil Claude dan saat guru mengelola soal)
function formSoal(x, simpan, hapus) {
  x = x || { tipe: 'pg', tanya: '', opsi: [], jawab: '', bahas: '' };
  bukaSheet(`<h2>${x.tanya ? 'Ubah soal' : 'Soal baru'}</h2>
    <form id="fS">
    <label>Jenis soal</label><select name="tipe">${Object.entries(TIPE_SOAL).map(([k, v]) => `<option value="${k}" ${x.tipe === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
    <label>Pertanyaan / pernyataan</label><textarea name="tanya" dir="auto" style="min-height:90px">${esc(x.tanya)}</textarea>
    <div id="fsPg"><label>Pilihan jawaban (satu per baris)</label><textarea name="opsi" dir="auto" style="min-height:110px">${esc((x.opsi || []).join('\n'))}</textarea></div>
    <div id="fsBs"><label>Kunci jawaban</label><select name="jawabBs"><option ${x.jawab === 'Benar' ? 'selected' : ''}>Benar</option><option ${x.jawab === 'Salah' ? 'selected' : ''}>Salah</option></select></div>
    <div id="fsJawab"><label id="fsJawabL">Kunci jawaban</label><input name="jawab" dir="auto" value="${esc(x.tipe === 'bs' ? '' : x.jawab)}"></div>
    <label>Pembahasan (boleh kosong)</label><textarea name="bahas" dir="auto" style="min-height:70px">${esc(x.bahas)}</textarea>
    <button class="w100" type="submit" style="margin-top:12px">Simpan</button>
    ${hapus ? '<button class="d w100" type="button" id="fsHapus" style="margin-top:8px">Hapus soal</button>' : ''}
    <button class="o w100" type="button" id="fsBatal" style="margin-top:8px">Batal</button></form>`);
  const f = $('#fS').elements;
  const atur = () => {
    const t = f.tipe.value;
    $('#fsPg').style.display = t === 'pg' ? '' : 'none';
    $('#fsBs').style.display = t === 'bs' ? '' : 'none';
    $('#fsJawab').style.display = t === 'bs' ? 'none' : '';
    $('#fsJawabL').textContent = t === 'pg' ? 'Kunci jawaban (tulis sama persis dengan salah satu pilihan)' : 'Kunci jawaban';
  };
  f.tipe.onchange = atur; atur();
  $('#fsBatal').onclick = tutupSheet;
  if (hapus) $('#fsHapus').onclick = () => { if (confirm('Hapus soal ini?')) hapus(); };
  $('#fS').onsubmit = e => {
    e.preventDefault();
    const t = f.tipe.value;
    const ns = rapikanSoal({ id: x.id, tipe: t, soal: f.tanya.value, pilihan: t === 'pg' ? f.opsi.value.split('\n') : [], jawaban: t === 'bs' ? f.jawabBs.value : f.jawab.value, pembahasan: f.bahas.value });
    if (!ns) return toast(!f.tanya.value.trim() ? 'Isi pertanyaannya' : t === 'pg' ? 'Isi minimal 2 pilihan, dan kunci jawaban harus sama dengan salah satu pilihan' : 'Isi kunci jawabannya');
    simpan(ns);
  };
}
// Guru: daftar soal satu bab
function viewKelolaSoal(mid) {
  live = () => viewKelolaSoal(mid);
  const m = MATERI.find(x => x.id === mid);
  if (!m) { live = viewMateri; return viewMateri(); }
  const soal = soalMateri(m);
  say(`<button class="o sm" id="back">‹ ${esc(m.judul || 'Kembali')}</button>
    <h2 style="margin-top:10px">🧠 Soal latihan pemahaman</h2>
    <div class="mu" style="margin-bottom:8px">${esc(labelBab(m))} · ketuk soal untuk mengubah atau menghapus.</div>
    <div class="c" id="sList">${soal.map((x, i) => `<div class="row" data-i="${i}"><div class="g">${ringkasSoalHtml(x, i)}</div><span class="mu">›</span></div>`).join('') || '<div class="empty">Belum ada soal.</div>'}</div>
    <button class="w100" id="sBaru">+ Tambah soal</button>
    ${soal.length ? '<button class="o w100" id="sCoba" style="margin-top:8px">▶️ Coba latihan ini</button>' : ''}`);
  const simpanSemua = async list => {
    try { await fb.db.collection('materi').doc(mid).update({ soal: list, tu: Date.now() }); tutupSheet(); toast('Tersimpan'); }
    catch (e) { toast(errTeks(e)); }
  };
  $('#back').onclick = () => viewMateriDetail(mid);
  $$('#sList .row').forEach(r => r.onclick = () => {
    const i = +r.dataset.i;
    formSoal(soal[i], ns => simpanSemua(soal.map((x, j) => j === i ? ns : x)), () => simpanSemua(soal.filter((x, j) => j !== i)));
  });
  $('#sBaru').onclick = () => formSoal(null, ns => simpanSemua([...soal, ns]));
  if ($('#sCoba')) $('#sCoba').onclick = () => mulaiPaham('m:' + mid, true);
}

// =================================================================
//                         VIDEO MATERI
// =================================================================
// Disimpan di dokumen materi: materi.video = [{ id, judul, url }]
const videoMateri = m => m && Array.isArray(m.video) ? m.video : [];
function idYoutube(u) {
  const x = String(u || '').trim().match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/))([A-Za-z0-9_-]{11})/);
  return x ? x[1] : '';
}
function stopSuara() { try { speechSynthesis.cancel(); } catch (e) { } }
function videoHtml(v) {
  const yt = idYoutube(v.url);
  const isi = yt ? `<div class="vid${/\/shorts\//i.test(v.url) ? " tegak" : ""}"><iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0&playsinline=1" title="${esc(v.judul || 'Video')}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`
    : /\.(mp4|webm|m4v)(\?|#|$)/i.test(v.url) ? `<video class="vidf" src="${esc(v.url)}" controls playsinline preload="metadata"></video>`
    : `<a class="btn o w100" href="${esc(v.url)}" target="_blank" rel="noopener">▶️ Buka video</a>`;
  return `<div class="vbox" data-v="${esc(v.id)}"><div class="r" style="align-items:center;margin-bottom:6px"><b class="g" dir="auto">${esc(v.judul || 'Video')}</b>${ROLE === 'guru' ? `<button class="o sm f0" data-ve="${esc(v.id)}">✏️</button><button class="o sm f0" data-vh="${esc(v.id)}">🗑</button>` : ''}</div>${isi}</div>`;
}
function formVideo(mid, v) {
  const m = MATERI.find(x => x.id === mid); if (!m) return;
  const box = $('#mVidForm'); if (!box) return;
  box.innerHTML = `<div class="c" style="margin:8px 0 0">
    <label>Judul video</label><input id="vJudul" dir="auto" value="${esc(v ? v.judul : '')}" placeholder="mis. Percakapan Pelajaran 17">
    <label>Link video</label><input id="vUrl" inputmode="url" value="${esc(v ? v.url : '')}" placeholder="https://youtu.be/…">
    <div class="mu" style="margin-top:4px">Tempel link dari YouTube (tombol <b>Bagikan → Salin link</b>).</div>
    <div class="r" style="margin-top:10px"><button id="vSimpan">💾 Simpan video</button><button id="vBatal" class="o">Batal</button></div>
    <div id="vMsg" class="mu" style="color:var(--rd)"></div></div>`;
  $('#vBatal').onclick = () => { box.innerHTML = ''; };
  $('#vSimpan').onclick = async () => {
    const url = $('#vUrl').value.trim(), judul = $('#vJudul').value.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) { $('#vMsg').textContent = 'Link belum benar. Salin link dari YouTube lalu tempel di sini.'; return; }
    const baru = { id: v ? v.id : 'v' + Date.now().toString(36), judul: judul || 'Video', url };
    const lama = videoMateri(m), i = lama.findIndex(x => x.id === baru.id);
    const list = lama.filter(x => x.id !== baru.id);
    list.splice(i < 0 ? list.length : i, 0, baru);
    $('#vSimpan').disabled = true;
    try { await fb.db.collection('materi').doc(mid).update({ video: list, tu: Date.now() }); m.video = list; toast('Video tersimpan'); viewMateriDetail(mid); }
    catch (e) { $('#vSimpan').disabled = false; toast(errTeks(e)); }
  };
  $('#vUrl').focus();
}
async function hapusVideo(mid, vid) {
  const m = MATERI.find(x => x.id === mid), v = videoMateri(m).find(x => x.id === vid); if (!v) return;
  if (!confirm(`Hapus video "${v.judul}" dari materi ini?\n(Video di YouTube tidak ikut terhapus.)`)) return;
  const list = videoMateri(m).filter(x => x.id !== vid);
  try { await fb.db.collection('materi').doc(mid).update({ video: list, tu: Date.now() }); m.video = list; toast('Video dihapus'); viewMateriDetail(mid); }
  catch (e) { toast(errTeks(e)); }
}

// =================================================================
//                         KAMUS (MUFRADAT)
// =================================================================
let kamusQ = '', kamusM = '';
function daftarKataHtml(list, sid) {
  const p = sid ? prog(sid) : null;
  return list.map(w => {
    const s = p ? p[w.id] : null, dot = p ? `<span class="dot ${dikuasai(s) ? 'ok' : s ? 'no' : ''}" title="${dikuasai(s) ? 'sudah hafal' : s ? 'sedang dihafal' : 'belum dilatih'}"></span>` : '';
    return `<div class="kr" data-id="${w.id}">${dot}<div class="g"><div class="mu" style="font-size:14px;color:var(--tx)">${esc(w.arti)}</div><span class="tag ${w.jenis}">${JENIS[w.jenis] || ''}</span>${w.lain ? ` <span class="mu">${lainLabel(w)}: <span class="ar" style="font-size:18px">${esc(w.lain)}</span></span>` : ''}</div><div class="ar">${esc(tampilKata(w))}</div></div>`;
  }).join('') || '<div class="empty">Belum ada kosakata.</div>';
}
function pasangKlikKata(sel) { $$(sel + ' .kr').forEach(r => r.onclick = () => { const w = KATA.find(x => x.id === r.dataset.id); detailKata(r.dataset.id); if (w) ucap(tampilKata(w)); }); }
function viewKamus() {
  live = viewKamus;
  if (kamusM && !materiTampil().some(m => m.id === kamusM)) kamusM = '';
  const semua = kataTampil().sort(cmpKata);
  const q = kamusQ.trim(), nq = norm(q), lq = q.toLowerCase();
  const list = semua.filter(w => (!kamusM || (w.m || []).includes(kamusM)) && (!q || (nq && norm(w.kata + (w.lain || '') + (w.mashdar || '') + (w.amr || '')).includes(nq)) || String(w.arti).toLowerCase().includes(lq)));
  const grup = {}; list.forEach(w => (grup[hurufAwal(w)] = grup[hurufAwal(w)] || []).push(w));
  const huruf = Object.keys(grup);
  const sid = ROLE === 'murid' ? ME.sid : null, p = sid ? prog(sid) : null;
  const hafal = p ? semua.filter(w => dikuasai(p[w.id])).length : 0;
  say(`<div class="r" style="margin-bottom:8px"><input id="kQ" type="search" placeholder="Cari kata atau arti…" value="${esc(kamusQ)}" aria-label="Cari"></div>
    <select id="kM" style="margin-bottom:8px" aria-label="Pilih bab"><option value="">📚 Kamus lengkap (semua bab)</option>${materiTampil().map(m => `<option value="${m.id}" ${m.id === kamusM ? 'selected' : ''}>${esc(labelBab(m))}</option>`).join('')}</select>
    <div class="mu">${kamusM ? `${semua.filter(w => (w.m || []).includes(kamusM)).length} kosakata di bab ini` : `${semua.length} kosakata dari semua bab`}, urut huruf hijaiyyah${p ? ` · ${hafal} sudah hafal <span class="dot ok" style="display:inline-block"></span>` : ''} · ketuk kata untuk mendengar 🔊</div>
    ${ROLE === 'guru' ? '<div class="r" style="margin:8px 0"><button class="o sm" id="kTambah">+ Tambah kata</button><button class="o sm" id="kWord">⬇️ Unduh Word</button></div>' : ''}
    ${huruf.length > 1 ? `<div class="huruf">${huruf.map(h => `<button data-h="${h}">${h}</button>`).join('')}</div>` : ''}
    <div id="kList">${huruf.map(h => `<div class="hh ar" id="h-${h}">${h}</div><div class="c" style="padding:4px 10px">${daftarKataHtml(grup[h], sid)}</div>`).join('') || `<div class="empty">${q || kamusM ? 'Tidak ada yang cocok.' : 'Belum ada kosakata.'}</div>`}</div>`);
  $('#kQ').oninput = e => { kamusQ = e.target.value; const pos = e.target.selectionStart; viewKamus(); const i = $('#kQ'); i.focus(); try { i.setSelectionRange(pos, pos); } catch (er) { } };
  $('#kM').onchange = e => { kamusM = e.target.value; viewKamus(); };
  $$('.huruf button').forEach(b => b.onclick = () => { const el = document.getElementById('h-' + b.dataset.h); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: 'smooth' }); });
  pasangKlikKata('#kList');
  if (ROLE === 'guru') {
    $('#kTambah').onclick = () => formKata(null, async w => {
      const ada = cariSama(w, KATA);
      if (ada) return toast(`Sudah ada: ${tampilKata(ada)}`);
      try { await fb.db.collection('kata').doc(w.id).set(Object.assign(w, { m: kamusM ? [kamusM] : [], t: Date.now() })); tutupSheet(); toast('Kata ditambahkan'); } catch (e) { toast(errTeks(e)); }
    });
    $('#kWord').onclick = () => { const m = MATERI.find(x => x.id === kamusM); unduhWord(list, m ? labelBab(m) : ''); };
  }
}
function detailKata(id) {
  const w = KATA.find(x => x.id === id); if (!w) return;
  const baris = (l, v, ar) => v ? `<tr><td>${l}</td><td><span class="${ar ? 'ar' : ''}">${esc(v)}</span>${ar ? ` <span style="white-space:nowrap">${tombolUcap(v)}</span>` : ''}</td></tr>` : '';
  const mat = (w.m || []).map(mid => MATERI.find(m => m.id === mid)).filter(Boolean);
  const s = ROLE === 'murid' ? prog(ME.sid)[w.id] : null;
  bukaSheet(`<div style="text-align:center"><div class="ar" style="font-size:42px;line-height:1.7;cursor:pointer" data-ucap="${esc(tampilKata(w))}">${esc(tampilKata(w))}</div><span class="tag ${w.jenis}">${JENIS[w.jenis]}</span>
      <div class="r" style="justify-content:center;margin-top:8px"><button class="o f0" data-ucap="${esc(tampilKata(w))}">🔊 Dengarkan</button><button class="o f0" data-ucap="${esc(tampilKata(w))}" data-pelan="1">🐢 Pelan</button></div>
      <div style="display:flex;justify-content:center">${pilihanSuaraHtml(true)}</div></div>
    ${infoSuaraHtml()}
    <table class="f" style="margin-top:10px">${baris('Arti', w.arti)}${baris(lainLabel(w), w.lain, 1)}${baris('Mashdar', w.mashdar, 1)}${baris("Fi'il amr", w.amr, 1)}${baris('Huruf jarr', w.jarr, 1)}</table>
    ${mat.length ? `<div class="mu" style="margin-top:8px">Materi: ${mat.map(m => esc(m.judul)).join(', ')}</div>` : ''}
    ${s ? `<div class="mu" style="margin-top:4px">Latihan: benar ${s[0]}×, salah ${s[1]}× · ${dikuasai(s) ? '✅ sudah hafal' : 'sedang dihafal'}</div>` : ''}
    ${ROLE === 'guru' ? '<button class="w100" id="dUbah" style="margin-top:12px">✏️ Ubah</button>' : ''}
    <button class="o w100" id="dTutup" style="margin-top:8px">Tutup</button>`);
  $('#dTutup').onclick = tutupSheet;
  if (ROLE === 'guru') $('#dUbah').onclick = () => formKata(w, async nw => {
    const db = fb.db;
    if (nw.id !== w.id && KATA.some(x => x.id === nw.id)) return toast('Kata itu sudah ada di kamus.');
    const d = Object.assign({}, nw, { m: w.m || [], t: w.t || Date.now() });
    try {
      if (nw.id !== w.id) { const b = db.batch(); b.set(db.collection('kata').doc(nw.id), d); b.delete(db.collection('kata').doc(w.id)); await b.commit(); }
      else await db.collection('kata').doc(w.id).set(d);
      tutupSheet(); toast('Tersimpan');
    } catch (e) { toast(errTeks(e)); }
  }, async () => {
    if (!confirm(`Hapus ${tampilKata(w)} dari kamus?`)) return;
    try { await fb.db.collection('kata').doc(w.id).delete(); tutupSheet(); toast('Kata dihapus'); } catch (e) { toast(errTeks(e)); }
  });
}
function formKata(w, simpan, hapus) {
  w = w || { kata: '', jenis: 'isim', lain: '', mashdar: '', amr: '', jarr: '', arti: '' };
  bukaSheet(`<h2>${w.kata ? 'Ubah kosakata' : 'Tambah kosakata'}</h2>
    <form id="fK">
    <div class="r"><div><label>Kosakata (mufrad / madhi)</label><input class="ar" name="kata" dir="rtl" value="${esc(w.kata)}" required></div>
      <div class="f0" style="width:42%"><label>Jenis</label><select name="jenis">${Object.entries(JENIS).map(([k, v]) => `<option value="${k}" ${w.jenis === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
    <label>Arti bahasa Indonesia</label><input name="arti" value="${esc(w.arti)}">
    <label>Jamak (isim) / Mudhari' (fi'il)</label><input class="ar" name="lain" dir="rtl" value="${esc(w.lain)}">
    <div class="r"><div><label>Mashdar</label><input class="ar" name="mashdar" dir="rtl" value="${esc(w.mashdar)}"></div><div><label>Fi'il amr</label><input class="ar" name="amr" dir="rtl" value="${esc(w.amr)}"></div></div>
    <label>Huruf jarr pendamping</label><input class="ar" name="jarr" dir="rtl" value="${esc(w.jarr)}">
    <button class="w100" type="submit" style="margin-top:12px">Simpan</button>
    ${hapus ? '<button class="d w100" type="button" id="fHapus" style="margin-top:8px">Hapus</button>' : ''}
    <button class="o w100" type="button" id="fBatal" style="margin-top:8px">Batal</button></form>`);
  $('#fBatal').onclick = tutupSheet;
  if (hapus) $('#fHapus').onclick = hapus;
  $('#fK').onsubmit = e => {
    e.preventDefault(); const f = e.target.elements, r = {};
    for (const k of ['kata', 'jenis', 'lain', 'mashdar', 'amr', 'jarr', 'arti']) r[k] = f[k].value;
    const nw = rapikanKata(r); if (!nw.kata) return toast('Isi kosakata');
    simpan(nw);
  };
}
// Unduh kamus sebagai tabel Word bernomor (seperti aplikasi Daftar Mufradat)
async function unduhWord(list, sub) {
  if (!list.length) return toast('Kamus masih kosong');
  toast('Menyiapkan file…');
  try { if (!window.JSZip) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'); }
  catch (e) { return toast('Tidak ada internet'); }
  const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const AF = 'Traditional Arabic';
  const pAr = t => `<w:p><w:pPr><w:bidi/><w:jc w:val="center"/><w:spacing w:before="40" w:after="40"/></w:pPr>${t ? `<w:r><w:rPr><w:rFonts w:ascii="${AF}" w:hAnsi="${AF}" w:cs="${AF}"/><w:rtl/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r>` : ''}</w:p>`;
  const pLat = (t, o = {}) => `<w:p><w:pPr><w:jc w:val="${o.c ? 'center' : 'left'}"/><w:spacing w:before="40" w:after="40"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${o.b ? '<w:b/>' : ''}<w:sz w:val="${o.s || 22}"/></w:rPr><w:t xml:space="preserve">${xe(t)}</w:t></w:r></w:p>`;
  const W = [550, 2100, 1000, 2200, 1900, 2100, 2300, 3650];
  const cell = (i, inner, head) => `<w:tc><w:tcPr><w:tcW w:w="${W[i]}" w:type="dxa"/><w:vAlign w:val="center"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="F1E3E6"/>' : ''}</w:tcPr>${inner}</w:tc>`;
  const H = ['No', 'Kosa Kata', 'Jenis', "Jamak / Mudhari'", 'Mashdar', 'Amr', 'Huruf Jarr', 'Arti'];
  const head = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${H.map((h, i) => cell(i, pLat(h, { b: 1, c: 1 }), 1)).join('')}</w:tr>`;
  const rows = list.map((w, n) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(0, pLat(String(n + 1), { c: 1 }))}${cell(1, pAr(w.kata))}${cell(2, pLat(JENIS[w.jenis] || w.jenis, { c: 1 }))}${cell(3, pAr(w.lain))}${cell(4, pAr(w.mashdar))}${cell(5, pAr(w.amr))}${cell(6, pAr(w.jarr))}${cell(7, pLat(w.arti))}</w:tr>`).join('');
  const b = '<w:top w:val="single" w:sz="6" w:color="999999"/><w:left w:val="single" w:sz="6" w:color="999999"/><w:bottom w:val="single" w:sz="6" w:color="999999"/><w:right w:val="single" w:sz="6" w:color="999999"/><w:insideH w:val="single" w:sz="4" w:color="BBBBBB"/><w:insideV w:val="single" w:sz="4" w:color="BBBBBB"/>';
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${pLat('Daftar Kosa Kata Bahasa Arab', { b: 1, c: 1, s: 32 })}${pLat(`${sub ? sub + ' · ' : ''}${AKTIF ? namaKelas(AKTIF) + ' · ' : ''}${list.length} kosa kata, diurutkan menurut huruf hijaiyyah`, { c: 1, s: 20 })}<w:tbl><w:tblPr><w:tblW w:w="15800" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${b}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${W.map(x => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${head}${rows}</w:tbl><w:p/><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:right="520" w:bottom="720" w:left="520" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml', doc);
  unduh(await z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), sub ? `Kosa Kata - ${sub.replace(/[\\/:*?"<>|]/g, '')}.docx` : 'Daftar Kosa Kata Arab.docx');
}

// =================================================================
//                              LATIHAN
// =================================================================
const TIPE = {
  campur: { n: 'Campuran', d: 'Semua jenis soal diacak' },
  kartu: { n: 'Kartu hafalan', d: 'Lihat kata, ingat artinya, lalu buka kartunya' },
  arti: { n: 'Tebak arti', d: 'Kata Arab → arti', ok: w => !!w.arti },
  kata: { n: 'Tebak kata Arab', d: 'Arti → kata Arab', ok: w => !!w.arti },
  lain: { n: "Jamak / Mudhari'", d: "Bentuk jamak isim atau mudhari' fi'il", ok: w => w.jenis !== 'harf' && !!w.lain },
  mashdar: { n: 'Mashdar', d: "Mashdar dari fi'il", ok: w => w.jenis === 'fiil' && !!w.mashdar },
  amr: { n: "Fi'il amr", d: 'Kata kerja perintah', ok: w => w.jenis === 'fiil' && !!w.amr },
};
let LAT = { jenis: 'kata', sumber: 'semua', tipe: 'campur', n: 10 };
let Q = null;
function kumpulanKata(sumber) {
  if (sumber.startsWith('m:')) return kataMateri(sumber.slice(2));
  if (sumber.startsWith('ids:')) { const s = new Set(sumber.slice(4).split(',')); return KATA.filter(w => s.has(w.id)); }
  if (sumber === 'belum' && ROLE === 'murid') { const p = prog(ME.sid); return kataTampil().filter(w => !dikuasai(p[w.id])); }
  return kataTampil();
}
function namaSumber(sumber) {
  if (sumber.startsWith('m:')) { const m = MATERI.find(x => x.id === sumber.slice(2)); return m ? m.judul : 'Materi'; }
  if (sumber.startsWith('ids:')) return 'Ulang kata yang salah';
  return sumber === 'belum' ? 'Kata yang belum hafal' : 'Semua kosakata';
}
// ---------- bunyi benar / salah (dibuat langsung, tanpa file suara) ----------
let BUNYI = localStorage.getItem('takallum-bunyi') !== '0', AC = null;
function bunyi(jenis) {
  if (!BUNYI) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const t0 = AC.currentTime + 0.02;
    const nada = (f, mulai, lama, tipe, vol) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = tipe; o.frequency.setValueAtTime(f, t0 + mulai);
      g.gain.setValueAtTime(0.0001, t0 + mulai);
      g.gain.exponentialRampToValueAtTime(vol, t0 + mulai + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + mulai + lama);
      o.connect(g); g.connect(AC.destination); o.start(t0 + mulai); o.stop(t0 + mulai + lama + 0.05);
    };
    if (jenis === 'benar') { nada(880, 0, 0.18, 'sine', 0.35); nada(1318.5, 0.1, 0.32, 'sine', 0.35); }
    else if (jenis === 'salah') { nada(196, 0, 0.22, 'square', 0.12); nada(147, 0.18, 0.34, 'square', 0.12); }
    else if (jenis === 'selesai') { [523.3, 659.3, 784, 1046.5].forEach((f, i) => nada(f, i * 0.12, i === 3 ? 0.6 : 0.22, 'triangle', 0.3)); }
  } catch (e) { }
}
function viewLatihanAwal(o) {
  live = null; Q = null;
  if (o) Object.assign(LAT, o);
  if (LAT.jenis === 'materi') return viewPahamAwal();
  const pool = kumpulanKata(LAT.sumber);
  const tipeOk = Object.keys(TIPE).filter(t => !TIPE[t].ok || pool.filter(TIPE[t].ok).length >= 4 && KATA.filter(TIPE[t].ok).length >= 4);
  if (!tipeOk.includes(LAT.tipe)) LAT.tipe = 'campur';
  const sumberOpts = [['semua', 'Semua kosakata'], ...(ROLE === 'murid' ? [['belum', 'Kata yang belum hafal']] : []), ...materiTampil().map(m => ['m:' + m.id, m.judul])];
  if (LAT.sumber.startsWith('ids:')) sumberOpts.unshift([LAT.sumber, 'Ulang kata yang salah']);
  say(`<h2>✏️ Latihan</h2>${jenisLatihanHtml()}
    ${ROLE === 'guru' ? '<div class="mu" style="margin-bottom:8px">Mode coba: hasil latihan guru tidak disimpan.</div>' : ''}
    <div class="c">
      <label>Kosakata dari</label><select id="lSum">${sumberOpts.map(([v, n]) => `<option value="${esc(v)}" ${v === LAT.sumber ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <div class="mu" style="margin-top:4px">${pool.length} kata</div>
      <label>Jenis latihan</label>
      <div class="chips" id="lTipe">${tipeOk.map(t => `<button data-t="${t}" class="${t === LAT.tipe ? 'on' : ''}">${TIPE[t].n}</button>`).join('')}</div>
      <div class="mu" style="margin-top:4px" id="lDesk">${esc(TIPE[LAT.tipe].d)}</div>
      <label>Jumlah soal</label>
      <div class="chips" id="lN">${[5, 10, 20, 30].map(n => `<button data-n="${n}" class="${n === LAT.n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <label>Bunyi saat menjawab</label>
      <div class="chips" id="lBunyi"><button data-b="1" class="${BUNYI ? 'on' : ''}">🔔 Nyala</button><button data-b="0" class="${BUNYI ? '' : 'on'}">🔕 Mati</button></div>
      <button class="w100" id="lMulai" style="margin-top:14px" ${pool.length < (LAT.tipe === 'kartu' ? 1 : 4) || KATA.length < 4 ? 'disabled' : ''}>Mulai latihan</button>
      ${KATA.length < 4 ? '<div class="mu" style="margin-top:6px">Latihan bisa dimulai setelah ada minimal 4 kosakata di kamus.</div>' : pool.length < 4 ? '<div class="mu" style="margin-top:6px">Kosakata di pilihan ini kurang dari 4.</div>' : ''}
    </div>
    ${ROLE === 'murid' ? riwayatLatihanHtml(HASIL.filter(h => h.sid === ME.sid), 5) : ''}`);
  pasangJenisLatihan();
  $('#lSum').onchange = e => viewLatihanAwal({ sumber: e.target.value });
  $$('#lTipe button').forEach(b => b.onclick = () => viewLatihanAwal({ tipe: b.dataset.t }));
  $$('#lN button').forEach(b => b.onclick = () => viewLatihanAwal({ n: +b.dataset.n }));
  $$('#lBunyi button').forEach(b => b.onclick = () => { BUNYI = b.dataset.b === '1'; localStorage.setItem('takallum-bunyi', BUNYI ? '1' : '0'); viewLatihanAwal(); if (BUNYI) bunyi('benar'); });
  $('#lMulai').onclick = mulaiLatihan;
}
function riwayatLatihanHtml(list, maks, hapus) {
  list = [...list].sort((a, b) => b.t - a.t).slice(0, maks);
  if (!list.length) return '';
  return `<div class="c"><h2>Latihan terakhir</h2>${list.map(h => `<div class="row" style="cursor:default"><div class="g"><b>${esc(h.sumber || '')}</b><div class="mu">${esc(namaMode(h.mode))} · ${fmtWaktu(h.t)}</div></div><b style="font-size:18px">${h.nilai}</b><span class="mu">${h.benar}/${h.total}</span>${hapus ? `<button class="o sm f0 hapusH" data-h="${h.id}" aria-label="Hapus latihan ini">🗑</button>` : ''}</div>`).join('')}</div>`;
}
// Bentuk satu soal pilihan ganda; null bila pilihan pengecohnya kurang
function buatSoal(w, tipe) {
  const ambil = (fld, filt, ar) => {
    const sudah = new Set([ar ? norm(fld(w)) : fld(w).toLowerCase()]), out = [];
    for (const x of acak(KATA)) {
      if (x.id === w.id || !filt(x)) continue;
      const v = fld(x); if (!v) continue;
      const k = ar ? norm(v) : v.toLowerCase(); if (sudah.has(k)) continue;
      sudah.add(k); out.push(v); if (out.length === 3) break;
    }
    return out.length === 3 ? acak([fld(w), ...out]) : null;
  };
  let s = null;
  if (tipe === 'arti') { const o = ambil(x => x.arti || '', () => true, false); if (o) s = { tanya: 'Apa arti kata ini?', q: tampilKata(w), qAr: true, opsi: o, jawab: w.arti, oAr: false }; }
  if (tipe === 'kata') { const o = ambil(tampilKata, () => true, true); if (o) s = { tanya: 'Apa bahasa Arabnya?', q: w.arti, qAr: false, opsi: o, jawab: tampilKata(w), oAr: true }; }
  if (tipe === 'lain') { const o = ambil(x => x.lain || '', x => x.jenis === w.jenis, true); if (o) s = { tanya: w.jenis === 'fiil' ? "Apa fi'il mudhari'-nya?" : 'Apa bentuk jamaknya?', q: w.kata, qAr: true, opsi: o, jawab: w.lain, oAr: true }; }
  if (tipe === 'mashdar') { const o = ambil(x => x.mashdar || '', x => x.jenis === 'fiil', true); if (o) s = { tanya: 'Apa mashdarnya?', q: w.kata, qAr: true, opsi: o, jawab: w.mashdar, oAr: true }; }
  if (tipe === 'amr') { const o = ambil(x => x.amr || '', x => x.jenis === 'fiil', true); if (o) s = { tanya: "Apa fi'il amr-nya?", q: w.kata, qAr: true, opsi: o, jawab: w.amr, oAr: true }; }
  if (s) { s.w = w; s.tipe = tipe; }
  return s;
}
function mulaiLatihan() {
  const pool = kumpulanKata(LAT.sumber), p = ROLE === 'murid' ? prog(ME.sid) : {};
  // Kata yang belum hafal / sering salah didahulukan, diacak sedikit
  const skor = w => { const s = p[w.id]; return (s ? (s[2] ? s[0] * 2 : 0) - s[1] * 2 : -1) + Math.random() * 3; };
  const urut = pool.map(w => [skor(w), w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const soal = [];
  for (const w of urut) {
    if (soal.length >= LAT.n) break;
    if (LAT.tipe === 'kartu') { soal.push({ w, tipe: 'kartu' }); continue; }
    const tipeList = LAT.tipe === 'campur' ? acak(['arti', 'kata', 'arti', 'kata', 'lain', 'mashdar', 'amr'].filter(t => TIPE[t].ok(w))) : [LAT.tipe];
    for (const t of tipeList) { if (!TIPE[t].ok(w)) continue; const s = buatSoal(w, t); if (s) { soal.push(s); break; } }
  }
  if (!soal.length) return toast('Tidak ada soal yang bisa dibuat dari pilihan ini.');
  Q = { soal: acak(soal), i: 0, jawab: [], mode: LAT.tipe, sumber: namaSumber(LAT.sumber) };
  tampilSoal();
}
function infoKataHtml(w) {
  const bag = [w.arti && esc(w.arti), w.lain && `${lainLabel(w)}: <span class="ar" style="font-size:20px">${esc(w.lain)}</span>`, w.mashdar && `Mashdar: <span class="ar" style="font-size:20px">${esc(w.mashdar)}</span>`, w.amr && `Amr: <span class="ar" style="font-size:20px">${esc(w.amr)}</span>`].filter(Boolean);
  return `<div class="c" style="margin-top:10px;text-align:center"><span class="ar" style="font-size:28px">${esc(tampilKata(w))}</span> ${tombolUcap(tampilKata(w))}<div class="mu">${bag.join(' · ')}</div></div>`;
}
function tampilSoal() {
  live = null;
  const s = Q.soal[Q.i], n = Q.soal.length;
  const atas = `<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${Q.i / n * 100}%"></i></div><span class="f0 mu">${Q.i + 1}/${n}</span><button class="o sm f0" id="qStop">Berhenti</button></div>`;
  if (s.tipe === 'kartu') {
    say(`${atas}<div class="kartu" id="qKartu"><div class="ar" style="font-size:46px;line-height:1.8">${esc(tampilKata(s.w))}</div><span class="tag ${s.w.jenis}">${JENIS[s.w.jenis]}</span>
      <div style="margin-top:8px">${tombolUcap(tampilKata(s.w))}</div>
      <div id="qBalik" style="margin-top:14px"><button class="o" id="qLihat">👀 Lihat arti</button></div></div>
      <div id="qNilai"></div>`);
    $('#qLihat').onclick = () => {
      const w = s.w;
      $('#qBalik').innerHTML = `<div style="font-size:22px;font-weight:700">${esc(w.arti)}</div>${[w.lain && `${lainLabel(w)}: <span class="ar" style="font-size:22px">${esc(w.lain)}</span>`, w.mashdar && `Mashdar: <span class="ar" style="font-size:22px">${esc(w.mashdar)}</span>`, w.amr && `Amr: <span class="ar" style="font-size:22px">${esc(w.amr)}</span>`].filter(Boolean).map(x => `<div class="mu">${x}</div>`).join('')}`;
      $('#qNilai').innerHTML = `<div class="r" style="margin-top:12px"><button class="o" id="qBelum" style="border-color:var(--rd);color:var(--rd)">🔁 Belum hafal</button><button id="qHafal" style="background:var(--ok);color:#fff">✅ Sudah hafal</button></div>`;
      $('#qBelum').onclick = () => { bunyi('salah'); jawabSoal(false); }; $('#qHafal').onclick = () => { bunyi('benar'); jawabSoal(true); };
    };
  } else {
    say(`${atas}<div class="soal"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}">${esc(s.q)}</div>${s.qAr ? tombolUcap(s.q) : ''}</div>
      <div class="opsi" id="qOpsi">${s.opsi.map((o, i) => `<button data-i="${i}" class="${s.oAr ? 'ar' : ''}">${esc(o)}</button>`).join('')}</div><div id="qInfo"></div>`);
    $$('#qOpsi button').forEach(b => b.onclick = () => {
      const pilih = s.opsi[+b.dataset.i], benar = pilih === s.jawab;
      $$('#qOpsi button').forEach(x => { x.disabled = true; x.style.opacity = 1; if (s.opsi[+x.dataset.i] === s.jawab) x.classList.add('benar'); });
      if (!benar) b.classList.add('salah');
      bunyi(benar ? 'benar' : 'salah'); if (navigator.vibrate && !benar) try { navigator.vibrate(120); } catch (e) { }
      $('#qInfo').innerHTML = `${infoKataHtml(s.w)}<button class="w100" id="qLanjut" style="margin-top:4px">${Q.i + 1 < n ? 'Lanjut →' : 'Lihat hasil'}</button>`;
      $('#qLanjut').onclick = () => jawabSoal(benar);
      if (benar) setTimeout(() => { if ($('#qLanjut')) $('#qLanjut').focus(); }, 0);
    });
  }
  $('#qStop').onclick = () => { if (Q.jawab.length && !confirm('Hentikan latihan? Jawaban sejauh ini tetap dihitung.')) return; Q.jawab.length ? selesaiLatihan() : viewLatihanAwal(); };
}
function jawabSoal(benar) {
  Q.jawab.push({ id: Q.soal[Q.i].w.id, ok: benar });
  Q.i++;
  if (Q.i < Q.soal.length) tampilSoal(); else selesaiLatihan();
}
async function selesaiLatihan() {
  const total = Q.jawab.length, benar = Q.jawab.filter(j => j.ok).length, nilai = Math.round(benar / total * 100);
  const salah = [...new Set(Q.jawab.filter(j => !j.ok).map(j => j.id))];
  setTimeout(() => bunyi('selesai'), 350);
  const pesan = pesanNilai(nilai);
  say(`<div class="c" style="text-align:center"><div class="mu">${esc(Q.sumber)} · ${esc(TIPE[Q.mode].n)}</div>
      <div style="font-size:56px;font-weight:800;color:var(--p)">${nilai}</div><div>${benar} dari ${total} ${Q.mode === 'kartu' ? 'sudah hafal' : 'benar'}</div><div style="margin-top:6px;font-weight:600">${pesan}</div>
      <div class="mu" id="qSimpan" style="margin-top:6px">${ROLE === 'murid' ? 'Menyimpan hasil…' : 'Mode coba guru: hasil tidak disimpan.'}</div></div>
    ${salah.length ? `<div class="c"><h2>Perlu diulang (${salah.length})</h2><div id="qSalah">${daftarKataHtml(salah.map(id => KATA.find(w => w.id === id)).filter(Boolean), null)}</div>
      <button class="w100" id="qUlang" style="margin-top:8px">🔁 Ulangi kata yang salah</button></div>` : ''}
    <button class="o w100" id="qLagi">Latihan lain</button>`);
  pasangKlikKata('#qSalah');
  if ($('#qUlang')) $('#qUlang').onclick = () => { LAT.sumber = 'ids:' + salah.join(','); LAT.n = Math.max(salah.length, 5); mulaiLatihan(); };
  $('#qLagi').onclick = () => { if (LAT.sumber.startsWith('ids:')) LAT.sumber = 'semua'; viewLatihanAwal(); };
  if (ROLE !== 'murid') return;
  const sid = ME.sid, lama = prog(sid), now = Date.now(), k = {};
  for (const j of Q.jawab) {
    const s = k[j.id] || [...(lama[j.id] || [0, 0, 0, 0])];
    if (j.ok) s[0]++; else s[1]++;
    s[2] = j.ok ? 1 : 0; s[3] = now; k[j.id] = s;
  }
  try {
    const db = fb.db, b = db.batch();
    b.set(db.collection('hasil').doc(), { sid, uid: ME.uid, t: now, mode: Q.mode, sumber: Q.sumber, benar, total, nilai, salah: salah.slice(0, 100) });
    b.set(db.collection('progres').doc(sid), { k, t: now }, { merge: true });
    await b.commit();
    if ($('#qSimpan')) $('#qSimpan').textContent = '✓ Hasil tersimpan dan terlihat oleh guru';
  } catch (e) { if ($('#qSimpan')) $('#qSimpan').textContent = 'Hasil belum tersimpan: ' + errTeks(e); }
}

// =================================================================
//                 LATIHAN PEMAHAMAN MATERI (per bab)
// =================================================================
const pesanNilai = nilai => nilai === 100 ? 'Mumtaz! Sempurna 🌟' : nilai >= 80 ? 'Jayyid jiddan! 👏' : nilai >= 60 ? 'Jayyid, terus berlatih 💪' : 'Ayo ulangi lagi, pasti bisa 🤲';
const namaMode = m => m === 'materi' ? 'Latihan pemahaman' : (TIPE[m] || {}).n || m;
const babBersoal = () => materiTampil().filter(m => soalMateri(m).length);
function jenisLatihanHtml() {
  return `<div class="chips" id="lJenis" style="margin-bottom:10px"><button data-j="kata" class="${LAT.jenis !== 'materi' ? 'on' : ''}">📚 Kosakata</button><button data-j="materi" class="${LAT.jenis === 'materi' ? 'on' : ''}">🧠 Pemahaman materi</button></div>`;
}
function pasangJenisLatihan() {
  $$('#lJenis button').forEach(b => b.onclick = () => viewLatihanAwal({ jenis: b.dataset.j }));
  $$('#lBunyi button').forEach(b => b.onclick = () => { BUNYI = b.dataset.b === '1'; localStorage.setItem('takallum-bunyi', BUNYI ? '1' : '0'); viewLatihanAwal(); if (BUNYI) bunyi('benar'); });
}
let PAHAM = { sumber: 'semua', n: 10 }, QP = null;
function soalDari(sumber) {
  const dari = m => soalMateri(m).map(x => Object.assign({ mid: m.id }, x));
  if (sumber.startsWith('m:')) { const m = MATERI.find(x => x.id === sumber.slice(2)); return m ? dari(m) : []; }
  return babBersoal().flatMap(dari);
}
function namaSumberPaham(sumber) {
  if (sumber.startsWith('m:')) { const m = MATERI.find(x => x.id === sumber.slice(2)); return m ? m.judul : 'Materi'; }
  return 'Semua bab';
}
function viewPahamAwal() {
  live = null; QP = null;
  const list = babBersoal();
  if (PAHAM.sumber !== 'semua' && !list.some(m => 'm:' + m.id === PAHAM.sumber)) PAHAM.sumber = 'semua';
  const pool = soalDari(PAHAM.sumber);
  say(`<h2>✏️ Latihan</h2>${jenisLatihanHtml()}
    ${ROLE === 'guru' ? '<div class="mu" style="margin-bottom:8px">Mode coba: hasil latihan guru tidak disimpan.</div>' : ''}
    <div class="c">
      <label>Soal dari</label><select id="pSum"><option value="semua">Semua bab (diacak)</option>${list.map(m => `<option value="m:${m.id}" ${'m:' + m.id === PAHAM.sumber ? 'selected' : ''}>${esc(labelBab(m))}</option>`).join('')}</select>
      <div class="mu" style="margin-top:4px">${pool.length} soal · pilihan ganda, benar/salah, dan isian singkat</div>
      <label>Jumlah soal</label>
      <div class="chips" id="pN">${[5, 10, 20, 0].map(n => `<button data-n="${n}" class="${n === PAHAM.n ? 'on' : ''}">${n || 'Semua'}</button>`).join('')}</div>
      <label>Bunyi saat menjawab</label>
      <div class="chips" id="lBunyi"><button data-b="1" class="${BUNYI ? 'on' : ''}">🔔 Nyala</button><button data-b="0" class="${BUNYI ? '' : 'on'}">🔕 Mati</button></div>
      <button class="w100" id="pMulai" style="margin-top:14px" ${pool.length ? '' : 'disabled'}>Mulai latihan</button>
      ${list.length ? '' : `<div class="mu" style="margin-top:6px">${ROLE === 'guru' ? 'Belum ada soal. Soal dibuat otomatis saat materi ditambahkan dari PDF, atau lewat 📖 Materi → buka bab → ✏️ Kelola soal.' : 'Guru belum menambahkan soal latihan pemahaman.'}</div>`}
    </div>
    ${ROLE === 'murid' ? riwayatLatihanHtml(HASIL.filter(h => h.sid === ME.sid && h.mode === 'materi'), 5) : ''}`);
  pasangJenisLatihan();
  $('#pSum').onchange = e => { PAHAM.sumber = e.target.value; viewPahamAwal(); };
  $$('#pN button').forEach(b => b.onclick = () => { PAHAM.n = +b.dataset.n; viewPahamAwal(); });
  $('#pMulai').onclick = () => mulaiPaham();
}
// semua = true: pakai semua soal bab itu (dari tombol di halaman materi)
function mulaiPaham(sumber, semua) {
  if (sumber) PAHAM.sumber = sumber;
  let soal = soalDari(PAHAM.sumber);
  if (PAHAM.sumber === 'semua') soal = acak(soal);
  soal = soal.slice(0, Math.min(semua || !PAHAM.n ? soal.length : PAHAM.n, 100));
  if (!soal.length) return toast('Belum ada soal.');
  LAT.jenis = 'materi';
  if (ROLE === 'murid' && curTab !== 'latihan') { curTab = 'latihan'; $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === 'latihan')); }
  QP = { soal: soal.map(x => x.tipe === 'pg' ? Object.assign({}, x, { opsi: acak(x.opsi) }) : x), i: 0, jawab: [], sumber: 'Pemahaman: ' + namaSumberPaham(PAHAM.sumber), asal: PAHAM.sumber };
  tampilPaham();
}
function tampilPaham() {
  live = null;
  const s = QP.soal[QP.i], n = QP.soal.length, ar = t => banyakArab(t) ? 'ar' : '';
  const atas = `<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${QP.i / n * 100}%"></i></div><span class="f0 mu">${QP.i + 1}/${n}</span><button class="o sm f0" id="qStop">Berhenti</button></div>`;
  let bawah;
  if (s.tipe === 'pg') bawah = `<div class="opsi" id="qOpsi">${s.opsi.map((o, i) => `<button data-i="${i}" dir="auto" class="${ar(o)}">${esc(o)}</button>`).join('')}</div>`;
  else if (s.tipe === 'bs') bawah = `<div class="opsi" id="qOpsi" style="grid-template-columns:1fr 1fr"><button data-v="Benar">✅ Benar</button><button data-v="Salah">❌ Salah</button></div>`;
  else bawah = `<textarea id="qIsi" dir="auto" placeholder="Tulis jawabanmu…" style="min-height:80px"></textarea><button class="w100" id="qCek" style="margin-top:8px">Periksa jawaban</button>`;
  say(`${atas}<div class="c"><div class="mu">${TIPE_SOAL[s.tipe]}${s.tipe === 'bs' ? ' · benar atau salah pernyataan ini?' : ''}</div>
      <div class="tanya ${ar(s.tanya)}" dir="auto">${teksSoal(s.tanya)}</div>${banyakArab(s.tanya) ? `<div style="margin-top:4px">${tombolUcap(s.tanya)}</div>` : ''}</div>
    ${bawah}<div id="qInfo"></div>`);
  const kunci = () => `<div style="margin-top:4px">Jawaban: <span dir="auto" class="${ar(s.jawab)}" style="${banyakArab(s.jawab) ? 'font-size:24px' : 'font-weight:600'}">${esc(s.jawab)}</span></div>${s.bahas ? `<div class="mu" style="margin-top:4px" dir="auto">${teksSoal(s.bahas)}</div>` : ''}`;
  const tunjuk = benar => {
    bunyi(benar ? 'benar' : 'salah'); if (navigator.vibrate && !benar) try { navigator.vibrate(120); } catch (e) { }
    $('#qInfo').innerHTML = `<div class="c" style="margin-top:10px;border-color:${benar ? 'var(--ok)' : 'var(--rd)'}"><b>${benar ? '✅ Benar' : '❌ Kurang tepat'}</b>${kunci()}</div>
      <button class="w100" id="qLanjut">${QP.i + 1 < n ? 'Lanjut →' : 'Lihat hasil'}</button>`;
    $('#qLanjut').onclick = () => jawabPaham(benar);
    setTimeout(() => { if ($('#qLanjut')) $('#qLanjut').focus(); }, 0);
  };
  if (s.tipe === 'pg') $$('#qOpsi button').forEach(b => b.onclick = () => {
    const benar = s.opsi[+b.dataset.i] === s.jawab;
    $$('#qOpsi button').forEach(x => { x.disabled = true; x.style.opacity = 1; if (s.opsi[+x.dataset.i] === s.jawab) x.classList.add('benar'); });
    if (!benar) b.classList.add('salah');
    tunjuk(benar);
  });
  if (s.tipe === 'bs') $$('#qOpsi button').forEach(b => b.onclick = () => {
    const benar = b.dataset.v === s.jawab;
    $$('#qOpsi button').forEach(x => { x.disabled = true; x.style.opacity = 1; if (x.dataset.v === s.jawab) x.classList.add('benar'); });
    if (!benar) b.classList.add('salah');
    tunjuk(benar);
  });
  if (s.tipe === 'isian') $('#qCek').onclick = () => {
    const v = $('#qIsi').value.trim();
    $('#qIsi').readOnly = true; $('#qCek').style.display = 'none';
    if (samaJawab(v, s.jawab)) return tunjuk(true);
    // Jawaban bebas: murid membandingkan sendiri dengan kunci jawaban
    $('#qInfo').innerHTML = `<div class="c" style="margin-top:10px"><b>Bandingkan dengan jawabanmu</b>${kunci()}</div>
      <div class="r"><button class="o" id="qSalahS" style="border-color:var(--rd);color:var(--rd)">🔁 Jawabanku salah</button><button id="qBenarS" style="background:var(--ok);color:#fff">✅ Jawabanku benar</button></div>`;
    $('#qSalahS').onclick = () => { bunyi('salah'); jawabPaham(false); };
    $('#qBenarS').onclick = () => { bunyi('benar'); jawabPaham(true); };
  };
  $('#qStop').onclick = () => { if (QP.jawab.length && !confirm('Hentikan latihan? Jawaban sejauh ini tetap dihitung.')) return; QP.jawab.length ? selesaiPaham() : keluarPaham(); };
}
function keluarPaham() {
  const asal = QP && QP.asal;
  if (ROLE === 'guru' && asal && asal.startsWith('m:')) return viewMateriDetail(asal.slice(2));
  viewLatihanAwal({ jenis: 'materi' });
}
function jawabPaham(benar) {
  QP.jawab.push({ i: QP.i, ok: benar });
  QP.i++;
  if (QP.i < QP.soal.length) tampilPaham(); else selesaiPaham();
}
async function selesaiPaham() {
  const total = QP.jawab.length, benar = QP.jawab.filter(j => j.ok).length, nilai = Math.round(benar / total * 100);
  const salah = QP.jawab.filter(j => !j.ok).map(j => QP.soal[j.i]), sumber = QP.sumber;
  setTimeout(() => bunyi('selesai'), 350);
  say(`<div class="c" style="text-align:center"><div class="mu">${esc(sumber)}</div>
      <div style="font-size:56px;font-weight:800;color:var(--p)">${nilai}</div><div>${benar} dari ${total} benar</div><div style="margin-top:6px;font-weight:600">${pesanNilai(nilai)}</div>
      <div class="mu" id="qSimpan" style="margin-top:6px">${ROLE === 'murid' ? 'Menyimpan hasil…' : 'Mode coba guru: hasil tidak disimpan.'}</div></div>
    ${salah.length ? `<div class="c"><h2>Perlu dipelajari lagi (${salah.length})</h2>${salah.map(x => `<div class="row" style="cursor:default;display:block"><div dir="auto" class="${banyakArab(x.tanya) ? 'ar' : ''}" style="${banyakArab(x.tanya) ? 'font-size:22px' : ''}">${teksSoal(x.tanya)}</div><div class="mu" style="margin-top:4px">Jawaban: <span dir="auto" class="${banyakArab(x.jawab) ? 'ar' : ''}" style="${banyakArab(x.jawab) ? 'font-size:20px' : ''}">${esc(x.jawab)}</span>${x.bahas ? ` · ${esc(x.bahas)}` : ''}</div></div>`).join('')}
      <button class="w100" id="qUlang" style="margin-top:8px">🔁 Ulangi soal yang salah</button></div>` : ''}
    <button class="o w100" id="qLagi">${ROLE === 'guru' && QP.asal.startsWith('m:') ? 'Kembali ke materi' : 'Latihan lain'}</button>`);
  if ($('#qUlang')) $('#qUlang').onclick = () => { QP = { soal: acak(salah).map(x => x.tipe === 'pg' ? Object.assign({}, x, { opsi: acak(x.opsi) }) : x), i: 0, jawab: [], sumber, asal: QP.asal }; tampilPaham(); };
  $('#qLagi').onclick = keluarPaham;
  if (ROLE !== 'murid') return;
  try {
    await fb.db.collection('hasil').add({ sid: ME.sid, uid: ME.uid, t: Date.now(), mode: 'materi', sumber, benar, total, nilai, salah: [] });
    if ($('#qSimpan')) $('#qSimpan').textContent = '✓ Hasil tersimpan dan terlihat oleh guru';
  } catch (e) { if ($('#qSimpan')) $('#qSimpan').textContent = 'Hasil belum tersimpan: ' + errTeks(e); }
}

// =================================================================
//                              ABSENSI
// =================================================================
const ABS = { H: 'Hadir', T: 'Terlambat', I: 'Izin', S: 'Sakit', A: 'Alpa' };
const ABS_PENDEK = { H: 'Hadir', T: 'Telat', I: 'Izin', S: 'Sakit', A: 'Alpa' };
// Terlambat tetap dihitung hadir
const hadirK = v => v === 'H' || v === 'T';
const ringkasAbs = v => `Hadir ${v.filter(x => x === 'H').length} · Telat ${v.filter(x => x === 'T').length} · Izin ${v.filter(x => x === 'I').length} · Sakit ${v.filter(x => x === 'S').length} · Alpa ${v.filter(x => x === 'A').length}`;
let absenTgl = today(), absenDraft = null;
function viewAbsen() {
  live = null;
  const kid = AKTIF || (KELAS.length === 1 ? KELAS[0].id : '');
  if (!kid) {
    say(`<div class="c"><h2>Absensi kelas mana?</h2><div class="chips">${urutKelas().map(k => `<button data-k="${k.id}">${esc(k.nama)}</button>`).join('') || '<div class="empty">Belum ada kelas.</div>'}</div></div>`);
    $$('#app .chips button').forEach(b => b.onclick = () => pilihKelas(b.dataset.k));
    return;
  }
  const docId = kid + '_' + absenTgl, doc = ABSEN.find(a => a.id === docId);
  if (!absenDraft || absenDraft.id !== docId) absenDraft = { id: docId, h: Object.assign({}, doc ? doc.h : {}), catatan: doc ? doc.catatan || '' : '' };
  const D = absenDraft, ms = muridUntuk(kid);
  const hitung = s => Object.values(D.h).filter(v => v === s).length;
  const riw = ABSEN.filter(a => a.kelas === kid).sort((a, b) => tglA(b).localeCompare(tglA(a))).slice(0, 30);
  say(`<div class="c"><div style="font-weight:700">${esc(namaKelas(kid))}</div><label>Tanggal</label><input type="date" id="aTgl" value="${absenTgl}">
      <div class="mu" style="margin-top:4px">${fmtTgl(absenTgl)} ${doc ? '· sudah tersimpan' : '· belum diisi'}</div>
      <div class="r" style="margin-top:8px"><button class="o sm" id="aSemua">✓ Semua hadir</button></div></div>
    <div class="c">${ms.map(m => `<div style="padding:8px 0;border-top:1px solid var(--bd)"><div style="margin-bottom:4px"><b>${esc(m.nama)}</b></div><div class="seg" data-sid="${m.id}">${Object.keys(ABS).map(k => `<button data-k="${k}" class="${k} ${D.h[m.id] === k ? 'on' : ''}">${ABS_PENDEK[k]}</button>`).join('')}</div></div>`).join('') || '<div class="empty">Belum ada murid. Tambahkan di menu 👥 Murid.</div>'}
      <label>Catatan pertemuan (materi yang dipelajari, dll.)</label><input id="aCat" value="${esc(D.catatan)}">
      <div class="mu" style="margin-top:8px" id="aHit">${ringkasAbs(Object.values(D.h))} · Belum ${ms.length - Object.keys(D.h).filter(k => muridById(k)).length}</div>
      <button class="w100" id="aSimpan" style="margin-top:10px">💾 Simpan absensi</button>
      ${doc ? '<button class="o w100" id="aHapus" style="margin-top:8px">Hapus absensi tanggal ini</button>' : ''}</div>
    <div class="c"><h2>Riwayat absensi</h2>${riw.map(a => { const v = Object.values(a.h || {}); return `<div class="row" data-t="${tglA(a)}"><div class="g"><b>${fmtTgl(tglA(a))}</b><div class="mu">${ringkasAbs(v)}${a.catatan ? ' · ' + esc(a.catatan) : ''}</div></div><span class="mu">›</span></div>`; }).join('') || '<div class="empty">Belum ada.</div>'}</div>`);
  $('#aTgl').onchange = e => { absenTgl = e.target.value || today(); absenDraft = null; viewAbsen(); };
  $('#aSemua').onclick = () => { ms.forEach(m => D.h[m.id] = 'H'); viewAbsen(); };
  $('#aCat').oninput = e => D.catatan = e.target.value;
  $$('.seg[data-sid] button').forEach(b => b.onclick = () => { const sid = b.parentElement.dataset.sid; D.h[sid] = b.dataset.k; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('#aHit').textContent = `${ringkasAbs(Object.values(D.h))} · Belum ${ms.length - Object.keys(D.h).filter(k => muridById(k)).length}`; });
  $$('#app .row[data-t]').forEach(r => r.onclick = () => { absenTgl = r.dataset.t; absenDraft = null; viewAbsen(); });
  $('#aSimpan').onclick = async () => {
    try { await fb.db.collection('absen').doc(docId).set({ kelas: kid, tgl: absenTgl, h: D.h, catatan: D.catatan.trim(), t: Date.now() }); toast('Absensi tersimpan'); setTimeout(viewAbsen, 300); } catch (e) { toast(errTeks(e)); }
  };
  if ($('#aHapus')) $('#aHapus').onclick = async () => {
    if (!confirm(`Hapus absensi ${fmtTgl(absenTgl)}?`)) return;
    try { await fb.db.collection('absen').doc(docId).delete(); absenDraft = null; toast('Dihapus'); setTimeout(viewAbsen, 300); } catch (e) { toast(errTeks(e)); }
  };
}

// =================================================================
//                       PERKEMBANGAN BELAJAR
// =================================================================
function ringkas(sid) {
  const abs = ABSEN.filter(a => a.h && a.h[sid]), hadir = abs.filter(a => hadirK(a.h[sid])).length;
  const hs = HASIL.filter(h => h.sid === sid).sort((a, b) => a.t - b.t);
  const m = muridById(sid), kk = kataUntuk(m && m.kelas), p = prog(sid), hafal = kk.filter(w => dikuasai(p[w.id])).length;
  const rata = hs.length ? Math.round(hs.reduce((s, h) => s + h.nilai, 0) / hs.length) : null;
  return { abs, hadir, persen: abs.length ? Math.round(hadir / abs.length * 100) : null, hs, rata, hafal, total: kk.length, p };
}
function grafikHtml(hs) {
  const d = hs.slice(-20);
  if (d.length < 2) return '<div class="mu">Grafik muncul setelah 2 kali latihan atau lebih.</div>';
  const W = 320, H = 130, L = 26, B = 18, xs = i => L + i * (W - L - 8) / (d.length - 1), ys = v => 8 + (100 - v) * (H - B - 8) / 100;
  const pts = d.map((h, i) => `${xs(i).toFixed(1)},${ys(h.nilai).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Grafik nilai latihan">
    ${[0, 50, 100].map(v => `<line x1="${L}" x2="${W - 4}" y1="${ys(v)}" y2="${ys(v)}" stroke="var(--bd)"/><text x="${L - 4}" y="${ys(v) + 4}" font-size="10" text-anchor="end" fill="var(--mu)">${v}</text>`).join('')}
    <polyline points="${pts}" fill="none" stroke="var(--p)" stroke-width="2.5" stroke-linejoin="round"/>
    ${d.map((h, i) => `<circle cx="${xs(i)}" cy="${ys(h.nilai)}" r="3.5" fill="var(--p)"><title>${fmtWaktu(h.t)}: ${h.nilai}</title></circle>`).join('')}
    <text x="${L}" y="${H - 3}" font-size="10" fill="var(--mu)">${d.length} latihan terakhir</text></svg>`;
}
function progresHtml(sid) {
  const R = ringkas(sid);
  const lemah = KATA.filter(w => R.p[w.id] && R.p[w.id][1] > 0 && !dikuasai(R.p[w.id])).sort((a, b) => R.p[b.id][1] - R.p[a.id][1]).slice(0, 10);
  const ng = NILAI.filter(n => n.sid === sid).sort((a, b) => b.tgl.localeCompare(a.tgl));
  return `<div class="stats">
      <div><b>${R.persen ?? '–'}${R.persen != null ? '%' : ''}</b><span>Kehadiran</span></div>
      <div><b>${R.rata ?? '–'}</b><span>Rata-rata latihan</span></div>
      <div><b>${R.hafal}<small style="font-size:13px;color:var(--mu)">/${R.total}</small></b><span>Kata sudah hafal</span></div>
      <div><b>${R.hs.length}</b><span>Kali latihan</span></div></div>
    <div class="bar" style="margin:6px 0 2px"><i style="width:${R.total ? R.hafal / R.total * 100 : 0}%;background:var(--ok)"></i></div>
    <div class="mu">Hafalan kosakata: kata dianggap hafal setelah dijawab benar minimal 2 kali dan jawaban terakhirnya benar.</div>
    <div class="c" style="margin-top:12px"><h2>Nilai latihan</h2>${grafikHtml(R.hs)}</div>
    <div class="c"><h2>Nilai dari guru</h2><div id="ngList">${ng.map(n => `<div class="row" data-n="${n.id}"><div class="g"><b>${esc(n.judul)}</b><div class="mu">${fmtTgl(n.tgl)}${n.catatan ? ' · ' + esc(n.catatan) : ''}</div></div><b style="font-size:20px">${esc(n.skor)}</b></div>`).join('') || '<div class="empty">Belum ada nilai.</div>'}</div>${ROLE === 'guru' ? '<button class="o w100" id="ngTambah" style="margin-top:6px">+ Tambah nilai</button>' : ''}</div>
    ${lemah.length ? `<div class="c"><h2>Kata yang sering salah</h2><div id="pLemah">${daftarKataHtml(lemah, null)}</div></div>` : ''}
    <div class="c"><h2>Kehadiran</h2>
      <div class="mu">Hadir ${R.hadir} (telat ${R.abs.filter(a => a.h[sid] === 'T').length}) · Izin ${R.abs.filter(a => a.h[sid] === 'I').length} · Sakit ${R.abs.filter(a => a.h[sid] === 'S').length} · Alpa ${R.abs.filter(a => a.h[sid] === 'A').length} (dari ${R.abs.length} pertemuan)</div>
      ${[...R.abs].sort((a, b) => tglA(b).localeCompare(tglA(a))).slice(0, 10).map(a => `<div class="row" style="cursor:default"><div class="g">${fmtTgl(tglA(a))}</div><span class="tag ${hadirK(a.h[sid]) ? 'ok' : a.h[sid] === 'A' ? 'no' : ''}">${ABS[a.h[sid]]}</span></div>`).join('')}</div>
    ${riwayatLatihanHtml(R.hs, ROLE === 'guru' ? 50 : 10, ROLE === 'guru')}
    ${ROLE === 'guru' && (R.hs.length || Object.keys(R.p).length) ? '<button class="o w100" id="pReset" style="margin-bottom:12px;color:var(--rd)">🗑 Hapus semua data latihan murid ini</button>' : ''}`;
}
function pasangProgres(sid) {
  pasangKlikKata('#pLemah');
  if (ROLE !== 'guru') return;
  const form = n => {
    bukaSheet(`<h2>${n ? 'Ubah nilai' : 'Tambah nilai'}</h2><div class="mu">${esc((muridById(sid) || {}).nama || '')}</div>
      <label>Jenis penilaian</label><input id="nJ" value="${esc(n ? n.judul : '')}" placeholder="misal: Ujian hafalan pelajaran 1" list="nJList">
      <datalist id="nJList">${[...new Set(NILAI.map(x => x.judul))].map(j => `<option value="${esc(j)}">`).join('')}</datalist>
      <div class="r"><div><label>Nilai (0–100)</label><input id="nS" type="number" inputmode="numeric" min="0" max="100" value="${esc(n ? n.skor : '')}"></div><div><label>Tanggal</label><input id="nT" type="date" value="${n ? n.tgl : today()}"></div></div>
      <label>Catatan (boleh kosong)</label><input id="nC" value="${esc(n ? n.catatan || '' : '')}">
      <button class="w100" id="nOk" style="margin-top:12px">Simpan</button>
      ${n ? '<button class="d w100" id="nDel" style="margin-top:8px">Hapus</button>' : ''}
      <button class="o w100" id="nX" style="margin-top:8px">Batal</button>`);
    $('#nX').onclick = tutupSheet;
    $('#nOk').onclick = async () => {
      const d = { sid, judul: $('#nJ').value.trim(), skor: Number($('#nS').value), tgl: $('#nT').value || today(), catatan: $('#nC').value.trim(), t: Date.now() };
      if (!d.judul) return toast('Isi jenis penilaian');
      if (!($('#nS').value !== '' && d.skor >= 0 && d.skor <= 100)) return toast('Nilai 0–100');
      try { n ? await fb.db.collection('nilai').doc(n.id).set(d) : await fb.db.collection('nilai').add(d); tutupSheet(); toast('Nilai tersimpan'); } catch (e) { toast(errTeks(e)); }
    };
    if (n) $('#nDel').onclick = async () => { if (!confirm('Hapus nilai ini?')) return; try { await fb.db.collection('nilai').doc(n.id).delete(); tutupSheet(); } catch (e) { toast(errTeks(e)); } };
  };
  $('#ngTambah').onclick = () => form(null);
  $$('.hapusH').forEach(b => b.onclick = async () => {
    if (!confirm('Hapus hasil latihan ini? (Status hafalan kata tidak berubah. Untuk mengulang dari nol, pakai "Hapus semua data latihan murid ini".)')) return;
    try { await fb.db.collection('hasil').doc(b.dataset.h).delete(); toast('Latihan dihapus'); } catch (e) { toast(errTeks(e)); }
  });
  if ($('#pReset')) $('#pReset').onclick = async () => {
    const nm = (muridById(sid) || {}).nama || '';
    if (!confirm(`Hapus SEMUA hasil latihan dan status hafalan ${nm}? Data ini tidak bisa dikembalikan.`)) return;
    try { await hapusDocs([...HASIL.filter(h => h.sid === sid).map(h => fb.db.collection('hasil').doc(h.id)), fb.db.collection('progres').doc(sid)]); toast('Data latihan dihapus'); } catch (e) { toast(errTeks(e)); }
  };
  $$('#ngList .row[data-n]').forEach(r => r.onclick = () => form(NILAI.find(x => x.id === r.dataset.n)));
}
function viewProgresSaya() {
  live = viewProgresSaya;
  const m = muridById(ME.sid);
  say(`<h2>📈 Perkembangan ${esc(m ? m.nama : '')}</h2>${progresHtml(ME.sid)}
    <div class="c"><h2>🔊 Suara pengucapan</h2>${pilihanSuaraHtml(false)}${petunjukSuaraHtml()}</div>
    <div class="c"><h2>Akun</h2><div class="mu">Masuk sebagai <b>${esc(m ? m.nama : '')}</b>${namaKelas(KID) ? ' · ' + esc(namaKelas(KID)) : ''}.</div>${tagBayar(m) ? '<div style="margin-top:6px">' + tagBayar(m) + '</div>' : ''}
      <button class="o w100" id="ganti" style="margin-top:8px">Bukan saya – ganti nama</button>
      <button class="o w100" id="out" style="margin-top:8px">Keluar</button></div>`);
  pasangProgres(ME.sid);
  $('#ganti').onclick = () => { stopAll(); live = null; $('#nav').style.display = 'none'; pilihNama(); };
  $('#out').onclick = () => { if (confirm('Keluar? Untuk masuk lagi perlu kode kelas.')) keluar(); };
}

// ---------- daftar murid (guru) ----------
function viewMuridList() {
  live = viewMuridList;
  const ms = muridTampil(), semuaK = !AKTIF && KELAS.length > 1;
  say(`<div class="r" style="margin-bottom:10px"><button id="mTambah">+ Tambah murid</button></div>
    ${(AKTIF ? [AKTIF] : urutKelas().map(k => k.id)).map(ringkasBayarHtml).join('')}
    <div class="c">${ms.map(m => { const R = ringkas(m.id); return `<div class="row" data-id="${m.id}"><div class="g"><b>${esc(m.nama)}</b>${semuaK ? ` <span class="tag">${esc(namaKelas(m.kelas) || 'tanpa kelas')}</span>` : ''}${tagBayar(m) ? '<div style="margin:2px 0">' + tagBayar(m) + '</div>' : ''}<div class="mu">Hadir ${R.persen ?? '–'}${R.persen != null ? '%' : ''} · Latihan ${R.hs.length}× (rata-rata ${R.rata ?? '–'}) · Hafal ${R.hafal} kata</div></div><span class="mu">›</span></div>`; }).join('') || '<div class="empty">Belum ada murid.</div>'}</div>`);
  $$('#app .row[data-id]').forEach(r => r.onclick = () => viewMuridDetail(r.dataset.id));
  if (AKTIF) pasangRingkasBayar(AKTIF);
  else if (KELAS.length === 1) pasangRingkasBayar(KELAS[0].id);
  else $$('#byKelas1,#byIngat').forEach(b => { b.disabled = true; b.title = 'Pilih kelas di pojok kanan atas'; });
  $('#mTambah').onclick = () => {
    bukaSheet(`<h2>Tambah murid</h2><label>Kelas</label><select id="tKelas">${urutKelas().map(k => `<option value="${k.id}" ${k.id === AKTIF ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select>
      <label>Nama murid (satu nama per baris)</label><textarea id="tNama" style="min-height:160px" placeholder="Ahmad\nFatimah\nZaid"></textarea>
      <button class="w100" id="tOk" style="margin-top:10px">Tambahkan</button><button class="o w100" id="tX" style="margin-top:8px">Batal</button>`);
    $('#tX').onclick = tutupSheet;
    $('#tOk').onclick = async () => {
      const kid = $('#tKelas').value; if (!kid) return toast('Buat kelas dulu di ⚙️ Atur');
      const ada = new Set(MURID.filter(m => m.kelas === kid).map(m => m.nama.toLowerCase()));
      const nama = [...new Set($('#tNama').value.split('\n').map(s => s.trim()).filter(Boolean))].filter(n => !ada.has(n.toLowerCase()));
      if (!nama.length) return toast('Tidak ada nama baru');
      try { const b = fb.db.batch(); nama.forEach(n => b.set(fb.db.collection('murid').doc(), { nama: n, kelas: kid, t: Date.now() })); await b.commit(); tutupSheet(); toast(`${nama.length} murid ditambahkan`); } catch (e) { toast(errTeks(e)); }
    };
  };
}
function viewMuridDetail(sid) {
  live = () => viewMuridDetail(sid);
  const m = muridById(sid); if (!m) return viewMuridList();
  say(`<button class="o sm" id="back">‹ Daftar murid</button>
    <h2 style="margin-top:10px">${esc(m.nama)}</h2><div class="mu" style="margin:-4px 0 8px">${esc(namaKelas(m.kelas) || 'Belum ada kelas')}</div>${kartuBayarHtml(m)}${progresHtml(sid)}
    ${KELAS.length > 1 ? `<label>Pindah ke kelas</label><select id="mKelas">${urutKelas().map(k => `<option value="${k.id}" ${k.id === m.kelas ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select>` : ''}
    <div class="r" style="margin-top:10px"><button class="o" id="mUbah">Ubah nama</button><button class="d" id="mHapus">Hapus murid</button></div>`);
  if ($('#mKelas')) $('#mKelas').onchange = async e => {
    if (!confirm(`Pindahkan ${m.nama} ke ${namaKelas(e.target.value)}? Murid perlu memasukkan kode kelas yang baru.`)) { e.target.value = m.kelas; return; }
    try { await fb.db.collection('murid').doc(sid).update({ kelas: e.target.value }); toast('Murid dipindahkan'); } catch (er) { toast(errTeks(er)); }
  };
  $('#back').onclick = viewMuridList;
  pasangProgres(sid); pasangKartuBayar(m);
  $('#mUbah').onclick = async () => { const n = prompt('Nama murid', m.nama); if (!n || !n.trim()) return; try { await fb.db.collection('murid').doc(sid).update({ nama: n.trim() }); } catch (e) { toast(errTeks(e)); } };
  $('#mHapus').onclick = async () => {
    if (!confirm(`Hapus ${m.nama} dari daftar murid? Riwayat latihan dan nilainya juga dihapus.`)) return;
    try {
      const db = fb.db;
      await hapusDocs([db.collection('murid').doc(sid), db.collection('progres').doc(sid), ...HASIL.filter(h => h.sid === sid).map(h => db.collection('hasil').doc(h.id)), ...NILAI.filter(n => n.sid === sid).map(n => db.collection('nilai').doc(n.id))]);
      toast('Murid dihapus'); viewMuridList();
    } catch (e) { toast(errTeks(e)); }
  };
}

// =================================================================
//                    LANGGANAN / PEMBAYARAN BULANAN
// =================================================================
// kelas.wajibBayar (bool) & kelas.tenggang (hari). murid.aktif = 'YYYY-MM-DD' (hari terakhir aktif),
// murid.aktifMs = akhir hari itu (dipakai aturan Firebase), murid.bayar = riwayat [{t, bulan, sampai}].
const HARI_MS = 86400000;
const akhirHari = s => new Date(s + 'T23:59:59.999').getTime();
const tglPendek = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
function tambahBulan(s, n) {
  const d = new Date(s + 'T00:00:00'), hari = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  const maks = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(hari, maks));
  return tglStr(d);
}
const wajibBayar = kid => { const k = kelasById(kid); return !!(k && k.wajibBayar); };
const tenggangKelas = kid => { const k = kelasById(kid); return k && k.tenggang != null ? Math.max(0, Number(k.tenggang) || 0) : 3; };
// Status: bebas (kelas tidak wajib bayar), aktif, segera (≤5 hari), tenggang, habis, belum
function statusBayar(m) {
  if (!m || !wajibBayar(m.kelas)) return { k: 'bebas', boleh: true, teks: 'Tidak wajib bayar' };
  if (!m.aktifMs || !m.aktif) return { k: 'belum', boleh: false, teks: 'Belum bayar' };
  const sisa = Math.ceil((m.aktifMs - Date.now()) / HARI_MS), tg = tenggangKelas(m.kelas);
  if (sisa > 5) return { k: 'aktif', boleh: true, sisa, teks: `Aktif s/d ${tglPendek(m.aktif)}` };
  if (sisa > 0) return { k: 'segera', boleh: true, sisa, teks: `Habis ${sisa === 1 ? 'besok' : sisa + ' hari lagi'} (${tglPendek(m.aktif)})` };
  if (m.aktifMs + tg * HARI_MS > Date.now()) return { k: 'tenggang', boleh: true, sisa, teks: `Masa tenggang, habis ${tglPendek(m.aktif)}` };
  return { k: 'habis', boleh: false, sisa, teks: `Habis sejak ${tglPendek(m.aktif)}` };
}
const WARNA_BAYAR = { aktif: 'ok', segera: 'wn', tenggang: 'wn', habis: 'rd', belum: 'rd' };
const tagBayar = m => { const s = statusBayar(m); return s.k === 'bebas' ? '' : `<span class="tagb ${WARNA_BAYAR[s.k]}">💳 ${esc(s.teks)}</span>`; };
// Perpanjang n bulan. Masih aktif / masa tenggang: lanjut dari tanggal habis. Sudah lewat: mulai hari ini.
function hitungPerpanjang(m, n) {
  const kemarin = tglStr(new Date(Date.now() - HARI_MS));
  const lanjut = m.aktif && m.aktifMs && m.aktifMs + tenggangKelas(m.kelas) * HARI_MS > Date.now();
  return tambahBulan(lanjut ? m.aktif : kemarin, n);
}
function dataAktif(m, sampai, bulan) {
  const riwayat = (Array.isArray(m.bayar) ? m.bayar : []).concat(bulan ? [{ t: Date.now(), bulan, sampai }] : []).slice(-36);
  return { aktif: sampai || null, aktifMs: sampai ? akhirHari(sampai) : 0, bayar: riwayat };
}
async function catatBayar(m, n) {
  const sampai = hitungPerpanjang(m, n);
  if (!confirm(`${m.nama} sudah bayar ${n} bulan?\nAktif sampai ${fmtTgl(sampai)}.`)) return;
  try { await fb.db.collection('murid').doc(m.id).update(dataAktif(m, sampai, n)); toast(`Aktif sampai ${tglPendek(sampai)}`); }
  catch (e) { toast(errTeks(e)); }
}
async function aktifkanKelas(kid, n) {
  const ms = muridUntuk(kid);
  if (!ms.length) return toast('Belum ada murid di kelas ini');
  if (!confirm(`Catat pembayaran ${n} bulan untuk SEMUA ${ms.length} murid ${namaKelas(kid)}?\n(Misalnya untuk kelas instansi yang dibayar sekaligus.)`)) return;
  try {
    for (let i = 0; i < ms.length; i += 400) { const b = fb.db.batch(); ms.slice(i, i + 400).forEach(m => b.update(fb.db.collection('murid').doc(m.id), dataAktif(m, hitungPerpanjang(m, n), n))); await b.commit(); }
    toast(`${ms.length} murid diaktifkan`);
  } catch (e) { toast(errTeks(e)); }
}
// Kartu ringkasan di daftar murid (guru)
function ringkasBayarHtml(kid) {
  if (!kid || !wajibBayar(kid)) return '';
  const ms = muridUntuk(kid), st = ms.map(m => [m, statusBayar(m)]);
  const n = k => st.filter(x => x[1].k === k).length;
  const belum = st.filter(x => !x[1].boleh || x[1].k === 'tenggang');
  return `<div class="c"><h2>💳 Langganan ${esc(namaKelas(kid))}</h2>
    <div class="mu">${n('aktif')} aktif · ${n('segera')} segera habis · ${n('tenggang')} masa tenggang · ${n('habis') + n('belum')} belum bayar / habis</div>
    <div class="r" style="margin-top:8px;flex-wrap:wrap"><button class="o sm" id="byKelas1">✅ Aktifkan semua 1 bulan</button>${belum.length ? '<button class="o sm" id="byIngat">📲 Ingatkan yang belum bayar</button>' : ''}</div></div>`;
}
function pasangRingkasBayar(kid) {
  if ($('#byKelas1')) $('#byKelas1').onclick = () => aktifkanKelas(kid, 1);
  if ($('#byIngat')) $('#byIngat').onclick = () => {
    const ms = muridUntuk(kid).filter(m => { const s = statusBayar(m); return !s.boleh || s.k === 'tenggang'; });
    const t = `Assalamu'alaikum 🙏\nMengingatkan iuran bulanan kelas *${namaKelas(kid)}* untuk:\n${ms.map((m, i) => `${i + 1}. ${m.nama}`).join('\n')}\n\nSetelah membayar, akses aplikasi kelas akan aktif kembali. Jazakumullahu khairan.`;
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  };
}
// Kartu langganan di halaman satu murid (guru)
function kartuBayarHtml(m) {
  if (!wajibBayar(m.kelas)) return '';
  const s = statusBayar(m), riw = (Array.isArray(m.bayar) ? m.bayar : []).slice(-6).reverse();
  return `<div class="c"><h2>💳 Langganan</h2><div>${tagBayar(m)}</div>
    <div class="r" style="margin-top:10px;flex-wrap:wrap"><button id="by1">✅ Sudah bayar 1 bulan</button><button class="o" id="by3">3 bulan</button></div>
    <details style="margin-top:10px"><summary class="mu">Atur tanggal sendiri / nonaktifkan</summary>
      <label>Aktif sampai tanggal</label><div class="r"><input type="date" id="byTgl" value="${esc(m.aktif || '')}"><button class="o f0" id="byTglOk">Simpan</button></div>
      ${s.k !== 'belum' ? '<button class="o w100" id="byStop" style="margin-top:8px;color:var(--rd)">Nonaktifkan sekarang</button>' : ''}</details>
    ${riw.length ? `<div class="mu" style="margin-top:10px">Riwayat: ${riw.map(r => `${fmtWaktu(r.t).split(',')[0]} – ${r.bulan} bln (s/d ${tglPendek(r.sampai)})`).join(' · ')}</div>` : ''}</div>`;
}
function pasangKartuBayar(m) {
  if (!$('#by1')) return;
  $('#by1').onclick = () => catatBayar(m, 1);
  $('#by3').onclick = () => catatBayar(m, 3);
  $('#byTglOk').onclick = async () => {
    const v = $('#byTgl').value; if (!v) return toast('Pilih tanggal');
    try { await fb.db.collection('murid').doc(m.id).update(dataAktif(m, v, 0)); toast(`Aktif sampai ${tglPendek(v)}`); } catch (e) { toast(errTeks(e)); }
  };
  if ($('#byStop')) $('#byStop').onclick = async () => {
    if (!confirm(`Nonaktifkan akses ${m.nama} sekarang?`)) return;
    const kemarin = tglStr(new Date(Date.now() - (tenggangKelas(m.kelas) + 1) * HARI_MS));
    try { await fb.db.collection('murid').doc(m.id).update(dataAktif(m, kemarin, 0)); toast('Akses dinonaktifkan'); } catch (e) { toast(errTeks(e)); }
  };
}
// Murid: layar terkunci saat langganan habis; terbuka sendiri begitu guru mencatat pembayaran
function viewKunci(m) {
  stopAll(); live = null; $('#nav').style.display = 'none';
  const s = statusBayar(m), wa = String(CONF.wa || '').replace(/\D/g, '').replace(/^0/, '62');
  const pesan = `Assalamu'alaikum, saya ${m ? m.nama : ''} (${namaKelas(KID)}) ingin membayar iuran bulanan kelas.`;
  say(`<div class="c" style="text-align:center;padding:24px 16px"><div style="font-size:48px">🔒</div>
    <h2 style="margin-top:6px">Langganan ${s.k === 'belum' ? 'belum aktif' : 'sudah berakhir'}</h2>
    <div class="mu">${esc(m ? m.nama : '')}${namaKelas(KID) ? ' · ' + esc(namaKelas(KID)) : ''}<br>${esc(s.teks)}</div>
    <div style="margin-top:12px">Silakan bayar iuran bulanan kepada guru. Setelah guru mencatat pembayaran, aplikasi akan terbuka kembali dengan sendirinya.</div>
    ${wa ? `<a class="btn w100" style="margin-top:14px;padding:12px;border-radius:12px;background:#1d7a46;color:#fff" href="https://wa.me/${wa}?text=${encodeURIComponent(pesan)}" target="_blank" rel="noopener">📲 Hubungi guru lewat WhatsApp</a>` : ''}
    <button class="o w100" id="kGanti" style="margin-top:10px">Bukan saya – ganti nama</button>
    <button class="o w100" id="kOut" style="margin-top:8px">Keluar</button></div>`);
  $('#kGanti').onclick = () => { stopAll(); pilihNama(); };
  $('#kOut').onclick = () => { if (confirm('Keluar? Untuk masuk lagi perlu kode kelas.')) keluar(); };
  let buka = false;
  const db = fb.db, cek = () => { const mm = muridById(ME.sid); if (!buka && mm && statusBayar(mm).boleh) { buka = true; jalankanMurid(); } };
  unsub.push(db.collection('config').doc('umum').onSnapshot(d => { CONF = d.exists ? d.data() : {}; }, () => { }));
  unsub.push(db.collection('kelas').onSnapshot(s => { KELAS = s.docs.map(d => Object.assign({ id: d.id }, d.data())); cek(); }, () => { }));
  unsub.push(db.collection('murid').onSnapshot(s => { MURID = s.docs.map(d => Object.assign({ id: d.id }, d.data())); cek(); }, () => { }));
}
// Murid: pengingat kecil saat langganan hampir habis / masa tenggang
function pengingatBayarHtml() {
  if (ROLE !== 'murid') return '';
  const s = statusBayar(muridById(ME.sid));
  if (s.k !== 'segera' && s.k !== 'tenggang') return '';
  return `<div class="c" style="border-color:var(--wn)"><b>💳 ${s.k === 'tenggang' ? 'Langganan sudah habis (masa tenggang)' : 'Langganan segera habis'}</b><div class="mu">${esc(s.teks)}. Silakan bayar iuran bulanan kepada guru agar aplikasi tetap bisa dibuka.</div></div>`;
}

// =================================================================
//                              ATUR (GURU)
// =================================================================
async function viewAtur() {
  live = null;
  let KODE = {}, guruLain = [];
  try { (await fb.db.collection('kode').get()).docs.forEach(d => KODE[d.data().kid] = d.id); } catch (e) { }
  if (ME.admin) try { const d = await fb.db.collection('config').doc('guru').get(); guruLain = d.exists ? d.data().emails || [] : []; } catch (e) { }
  if (curTab !== 'atur') return;
  const link = location.origin + location.pathname;
  const ks = urutKelas();
  say(`<div class="c"><h2>Kelas</h2><div class="mu">Setiap kelas punya kode sendiri. Murid hanya melihat materi, kosakata, dan absensi kelasnya.</div>
      <div id="kList">${ks.map(k => `<div class="row" style="cursor:default"><div class="g"><b>${esc(k.nama)}</b><div class="mu">Kode: <b>${esc(KODE[k.id] || '– belum ada –')}</b> · ${MURID.filter(m => m.kelas === k.id).length} murid</div></div>
        <button class="o sm f0" data-ubah="${k.id}">Ubah</button><button class="o sm f0" data-wa="${k.id}" ${KODE[k.id] ? '' : 'disabled'} aria-label="Undang lewat WhatsApp">📲</button></div>`).join('') || '<div class="empty">Menyiapkan kelas…</div>'}</div>
      <button class="o w100" id="kBaru" style="margin-top:8px">+ Tambah kelas</button></div>
    ${ME.admin ? `<div class="c"><h2>Guru lain</h2><div class="mu">Guru lain bisa mengisi materi, absensi, dan nilai. Mereka masuk lewat <b>Saya guru</b> dengan email ini.</div>
      <div id="gList">${guruLain.map(e => `<div class="row" style="cursor:default"><div class="g">${esc(e)}</div><button class="o sm" data-e="${esc(e)}">Hapus</button></div>`).join('') || '<div class="empty">Belum ada.</div>'}</div>
      <div class="r"><input id="gEm" type="email" autocapitalize="none" placeholder="email guru"><button class="f0" id="gAdd">+ Tambah</button></div></div>` : ''}
    <div class="c"><h2>💳 Langganan bulanan</h2><div class="mu">Nyalakan <b>Wajib bayar bulanan</b> per kelas lewat tombol <b>Ubah</b> di atas. Catat pembayaran di 👥 Murid → nama murid → <b>✅ Sudah bayar</b>.<br>Nomor WhatsApp di bawah ditampilkan kepada murid yang langganannya habis.</div>
      <label>Nomor WhatsApp guru</label><div class="r"><input id="sWa" type="tel" inputmode="tel" placeholder="08xxxxxxxxxx" value="${esc(CONF.wa || '')}"><button class="o f0" id="sWaOk">Simpan</button></div></div>
    <div class="c"><h2>🔊 Suara pengucapan</h2>${pilihanSuaraHtml(false)}${petunjukSuaraHtml()}</div>
    <div class="c"><h2>Coba latihan</h2><div class="mu">Lihat latihan seperti yang dilihat murid${AKTIF ? ' ' + esc(namaKelas(AKTIF)) : ''}.</div><button class="o w100" id="sLat" style="margin-top:8px">✏️ Buka latihan (mode coba)</button></div>
    <div class="c"><h2>Unduh</h2><div class="mu">${AKTIF ? 'Untuk ' + esc(namaKelas(AKTIF)) : 'Untuk semua kelas'} (ganti kelas di pojok kanan atas).</div>
      <button class="o w100" id="sWord" style="margin-top:8px">⬇️ Kamus kosakata (Word)</button>
      <button class="o w100" id="sRekap" style="margin-top:8px">⬇️ Rekap perkembangan murid (Excel/CSV)</button>
      <button class="o w100" id="sJson" style="margin-top:8px">⬇️ Cadangan semua data (JSON)</button></div>
    <div class="c"><h2>Hapus data latihan</h2><div class="mu">Menghapus semua hasil latihan dan status hafalan murid ${AKTIF ? esc(namaKelas(AKTIF)) : 'di semua kelas'}, misalnya setelah masa uji coba. Materi, kosakata, absensi, dan nilai dari guru tidak ikut terhapus. Untuk satu murid saja, buka 👥 Murid → nama murid.</div>
      <button class="o w100" id="sHapusLat" style="margin-top:8px;color:var(--rd)">🗑 Hapus semua data latihan</button></div>
    <div class="c"><div class="mu">Masuk sebagai ${esc(ME.email)}${ME.admin ? ' (guru utama)' : ''}</div><button class="o w100" id="sOut" style="margin-top:8px">Keluar</button></div>`);

  const formKelas = k => {
    const kodeLama = k ? KODE[k.id] || '' : '';
    bukaSheet(`<h2>${k ? 'Ubah kelas' : 'Kelas baru'}</h2>
      <label>Nama kelas</label><input id="fkNama" value="${esc(k ? k.nama : '')}" placeholder="misal: Bahasa Arab Pemula">
      <label>Kode kelas (untuk murid masuk; huruf/angka tanpa spasi, minimal 4)</label><input id="fkKode" value="${esc(kodeLama)}" autocapitalize="none" autocomplete="off" placeholder="misal: arab2026a">
      ${k && kodeLama ? '<div class="mu" style="margin-top:4px">Jika kode diganti, murid kelas ini harus memasukkan kode baru.</div>' : ''}
      <label class="cek" style="margin-top:14px"><input type="checkbox" id="fkBayar" ${k && k.wajibBayar ? 'checked' : ''}> 💳 Wajib bayar bulanan (murid yang belum bayar tidak bisa membuka aplikasi)</label>
      <div id="fkTgBox" style="${k && k.wajibBayar ? '' : 'display:none'}"><label>Masa tenggang setelah tanggal habis (hari)</label><input id="fkTg" type="number" min="0" max="31" inputmode="numeric" value="${esc(k && k.tenggang != null ? k.tenggang : 3)}">
        ${k && !k.wajibBayar && MURID.some(m => m.kelas === k.id) ? '<div class="mu" style="margin-top:4px">⚠️ Setelah disimpan, murid kelas ini yang belum dicatat bayar langsung terkunci. Catat dulu pembayarannya di 👥 Murid, atau pakai <b>✅ Aktifkan semua 1 bulan</b>.</div>' : ''}</div>
      <button class="w100" id="fkOk" style="margin-top:12px">Simpan</button>
      ${k ? '<button class="d w100" id="fkDel" style="margin-top:8px">Hapus kelas</button>' : ''}
      <button class="o w100" id="fkX" style="margin-top:8px">Batal</button>`);
    $('#fkX').onclick = tutupSheet;
    $('#fkBayar').onchange = e => { $('#fkTgBox').style.display = e.target.checked ? '' : 'none'; };
    $('#fkOk').onclick = async () => {
      const nama = $('#fkNama').value.trim(), kode = $('#fkKode').value.trim();
      const wajib = $('#fkBayar').checked, tg = Math.max(0, Math.min(31, parseInt($('#fkTg').value, 10) || 0));
      if (!nama) return toast('Isi nama kelas');
      if (!kodeOk(kode)) return toast('Kode: minimal 4 huruf/angka, tanpa spasi');
      if (kodeLama && kode !== kodeLama && !confirm('Ganti kode kelas? Murid kelas ini harus memasukkan kode baru.')) return;
      const db = fb.db, kref = k ? db.collection('kelas').doc(k.id) : db.collection('kelas').doc();
      try {
        if (kode !== kodeLama) { const d = await db.collection('kode').doc(kode).get(); if (d.exists && d.data().kid !== kref.id) return toast('Kode itu sudah dipakai kelas lain'); }
        const b = db.batch();
        b.set(kref, { nama, urut: k ? k.urut ?? 0 : KELAS.length + 1, t: k ? k.t || Date.now() : Date.now(), wajibBayar: wajib, tenggang: tg }, { merge: true });
        if (kode !== kodeLama) { if (kodeLama) b.delete(db.collection('kode').doc(kodeLama)); b.set(db.collection('kode').doc(kode), { kid: kref.id }); }
        await b.commit(); tutupSheet(); toast('Kelas tersimpan'); viewAtur();
      } catch (e) { toast(errTeks(e)); }
    };
    if (k) $('#fkDel').onclick = async () => {
      const n = MURID.filter(m => m.kelas === k.id).length;
      if (n) return toast(`Masih ada ${n} murid di kelas ini. Pindahkan atau hapus dulu.`);
      if (KELAS.length < 2) return toast('Minimal harus ada satu kelas.');
      if (!confirm(`Hapus kelas ${k.nama}? Absensinya ikut terhapus. Materi tetap ada untuk kelas lain.`)) return;
      try {
        const db = fb.db, b = db.batch();
        b.delete(db.collection('kelas').doc(k.id));
        if (kodeLama) b.delete(db.collection('kode').doc(kodeLama));
        ABSEN.filter(a => a.kelas === k.id).forEach(a => b.delete(db.collection('absen').doc(a.id)));
        MATERI.filter(m => (m.kelas || []).includes(k.id)).forEach(m => b.update(db.collection('materi').doc(m.id), { kelas: m.kelas.filter(x => x !== k.id) }));
        await b.commit(); if (AKTIF === k.id) pilihKelas(''); tutupSheet(); toast('Kelas dihapus'); viewAtur();
      } catch (e) { toast(errTeks(e)); }
    };
  };
  $$('#kList [data-ubah]').forEach(b => b.onclick = () => formKelas(kelasById(b.dataset.ubah)));
  $('#kBaru').onclick = () => formKelas(null);
  $$('#kList [data-wa]').forEach(b => b.onclick = () => {
    const k = kelasById(b.dataset.wa), kode = KODE[k.id];
    const t = `Assalamu'alaikum. Silakan buka aplikasi kelas *${k.nama}* untuk membaca materi, menghafal kosakata, dan latihan:\n${link}\n\nPilih *Saya murid*, masukkan kode kelas: *${kode}*, lalu pilih nama masing-masing.\n\nAgar mudah dibuka, pasang ke layar utama HP: menu browser (⋮ atau ⬆️) → *Tambahkan ke layar utama*.`;
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  });
  if (ME.admin) {
    const simpanGuru = async list => { try { await fb.db.collection('config').doc('guru').set({ emails: list }); toast('Tersimpan'); viewAtur(); } catch (e) { toast(errTeks(e)); } };
    $('#gAdd').onclick = () => { const e = $('#gEm').value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(e)) return toast('Email tidak valid'); if (guruLain.includes(e)) return toast('Sudah ada'); simpanGuru([...guruLain, e]); };
    $$('#gList button[data-e]').forEach(b => b.onclick = () => { if (confirm(`Hapus ${b.dataset.e}?`)) simpanGuru(guruLain.filter(x => x !== b.dataset.e)); });
  }
  $('#sWaOk').onclick = async () => {
    const wa = $('#sWa').value.replace(/[^\d+]/g, '');
    if (wa && wa.replace(/\D/g, '').length < 9) return toast('Nomor WhatsApp belum benar');
    try { await fb.db.collection('config').doc('umum').set({ wa }, { merge: true }); CONF.wa = wa; toast('Nomor tersimpan'); } catch (e) { toast(errTeks(e)); }
  };
  $('#sLat').onclick = () => viewLatihanAwal({ sumber: 'semua' });
  $('#sWord').onclick = () => unduhWord(kataTampil().sort(cmpKata));
  $('#sRekap').onclick = () => {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const ms = muridTampil(), sids = new Set(ms.map(m => m.id));
    const judulN = [...new Set(NILAI.filter(n => sids.has(n.sid)).map(n => n.judul))];
    const head = ['Nama', 'Kelas', 'Kehadiran %', 'Hadir (termasuk telat)', 'Terlambat', 'Izin', 'Sakit', 'Alpa', 'Kali latihan', 'Rata-rata latihan', 'Kata hafal', 'Total kata', ...judulN];
    const rows = ms.map(m => {
      const R = ringkas(m.id), c = s => R.abs.filter(a => a.h[m.id] === s).length;
      return [m.nama, namaKelas(m.kelas), R.persen ?? '', R.hadir, c('T'), c('I'), c('S'), c('A'), R.hs.length, R.rata ?? '', R.hafal, R.total, ...judulN.map(j => { const n = NILAI.filter(x => x.sid === m.id && x.judul === j).sort((a, b) => b.tgl.localeCompare(a.tgl))[0]; return n ? n.skor : ''; })];
    });
    unduh('﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n'), `rekap-${(AKTIF ? namaKelas(AKTIF) : 'semua-kelas').replace(/[^\w-]+/g, '-')}-${today()}.csv`, 'text/csv');
  };
  $('#sJson').onclick = () => unduh(JSON.stringify({ app: 'kelas-at-takallum', versi: 2, waktu: new Date().toISOString(), kelas: KELAS, murid: MURID, materi: MATERI, kata: KATA, absen: ABSEN, nilai: NILAI, hasil: HASIL, progres: PROG }, null, 1), `cadangan-kelas-at-takallum-${today()}.json`, 'application/json');
  $('#sHapusLat').onclick = async () => {
    const sids = new Set(muridTampil().map(m => m.id));
    const hs = HASIL.filter(h => sids.has(h.sid)), ps = Object.keys(PROG).filter(s => sids.has(s));
    if (!hs.length && !ps.length) return toast('Tidak ada data latihan');
    if (!confirm(`Hapus ${hs.length} hasil latihan dan status hafalan ${ps.length} murid (${AKTIF ? namaKelas(AKTIF) : 'semua kelas'})?`)) return;
    if (!confirm('Yakin? Data ini tidak bisa dikembalikan. Sebaiknya unduh cadangan dulu.')) return;
    try { await hapusDocs([...hs.map(h => fb.db.collection('hasil').doc(h.id)), ...ps.map(s => fb.db.collection('progres').doc(s))]); toast('Data latihan dihapus'); } catch (e) { toast(errTeks(e)); }
  };
  $('#sOut').onclick = () => { if (confirm('Keluar dari akun guru?')) keluar(); };
}

// =================================================================
//                              MULAI
// =================================================================
(function init() {
  const cfg = window.FIREBASE_CONFIG || {};
  if ('serviceWorker' in navigator) {
    const adaLama = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!adaLama || $('#versiBaru')) return;
      document.body.insertAdjacentHTML('beforeend', `<div id="versiBaru" style="position:fixed;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:30;background:var(--p);color:var(--pt);border-radius:12px;padding:10px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 20px rgba(0,0,0,.25)">
        <div style="flex:1;font-size:14px">✨ Versi baru aplikasi tersedia.</div><button id="vbOk" style="background:var(--pt);color:var(--p);min-height:36px;padding:6px 12px">Muat ulang</button><button id="vbX" style="background:transparent;color:var(--pt);min-height:36px;padding:6px 8px">✕</button></div>`);
      $('#vbOk').onclick = () => location.reload();
      $('#vbX').onclick = () => $('#versiBaru').remove();
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => { });
  }
  if (!window.firebase) { say('<b>Tidak ada internet</b><div class="mu">Sambungkan internet lalu muat ulang.</div>'); return; }
  if (!cfg.apiKey || cfg.apiKey === 'GANTI') { say('<b>Aplikasi belum diatur</b><div class="mu">Isi pengaturan Firebase di file config.js (lihat README).</div>'); return; }
  firebase.initializeApp(cfg);
  fb = { auth: firebase.auth(), db: firebase.firestore() };
  fb.db.enablePersistence({ synchronizeTabs: true }).catch(() => { });
  fb.auth.onAuthStateChanged(u => {
    stopAll(); tutupSheet(); live = null;
    if (!u) { $('#nav').style.display = 'none'; ROLE = null; return viewLanding(); }
    if (u.isAnonymous) mulaiMurid(u); else cekGuru(u);
  });
})();
