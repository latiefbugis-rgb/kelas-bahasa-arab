// Kelas Bahasa Arab – materi dari foto (lewat Claude), kamus mufradat urut hijaiyyah,
// latihan & hafalan, absensi, nilai, dan perkembangan belajar.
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
// Jenis baris: 'a' = Arab saja, 'c' = campuran (penjelasan Latin berisi kata Arab), 'l' = Latin
const jenisBaris = s => { const a = (String(s).match(/[\u0621-\u064A\u0671-\u06D3]/g) || []).length, l = (String(s).match(/[A-Za-z]/g) || []).length; return a && l >= 3 ? 'c' : a ? 'a' : 'l'; };
// Bungkus setiap potongan Arab dalam teks Latin agar huruf & arahnya rapi
const RE_RUN_AR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:[\s\u00A0]+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;
const bungkusArab = html => html.replace(new RegExp('\\(\\s*(' + RE_RUN_AR.source + ')\\s*\\)|(' + RE_RUN_AR.source + ')', 'g'), (_, a, b) => `<span class="arin" dir="rtl">${a ? '(' + tandaiKata(a) + ')' : tandaiKata(b)}</span>`);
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
let SUARA = (() => { try { return JSON.parse(localStorage.getItem('arab-suara')) || { g: 'L', uri: '' }; } catch (e) { return { g: 'L', uri: '' }; } })();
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
function simpanSuara(o) { SUARA = Object.assign({}, SUARA, o); try { localStorage.setItem('arab-suara', JSON.stringify(SUARA)); } catch (e) { } }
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
  const kw = e.target.closest('.isi .kw');
  if (kw && KATA.some(w => w.id === kw.dataset.kw)) { e.stopPropagation(); bukaKataDariMateri(kw.dataset.kw); return; }
  const p = e.target.closest('.isi .pa, .isi .arin');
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

// Aturan menulis bagian Struktur (dipakai di perintah foto dan perintah struktur)
const ATURAN_STRUKTUR = `- Pilih 2–5 struktur (qawa'id / pola kalimat) terpenting yang BENAR-BENAR muncul di materi, untuk murid pemula. Misalnya: isim isyarah, dhamir, idhafah, na'at-man'ut, mubtada'-khabar, fi'il madhi/mudhari'/amr, huruf jarr, kata tanya, harf nashb/jazm, dan sejenisnya.
- Untuk setiap struktur tulis: baris judul diawali "# " (nama Arab berharakat + nama Indonesia), lalu penjelasan singkat bahasa Indonesia (1–3 kalimat), lalu pola/rumusnya sebagai butir diawali "- ", lalu 2–4 contoh kalimat dari materi.
- Setiap contoh kalimat Arab ditulis berharakat lengkap pada barisnya sendiri, dan tepat di bawahnya terjemahan bahasa Indonesia diawali "> ".
- Tebalkan kata yang menunjukkan struktur itu dengan **...** (misalnya **هٰذَا** كِتَابٌ).
- Jangan menulis struktur yang tidak ada di materi, dan jangan menambahkan latihan.`;
const PROMPT_STRUKTUR = isi => `Saya guru bahasa Arab. Berikut teks materi pelajaran yang sudah dipelajari murid. Tolong buatkan bagian STRUKTUR (kaidah tata bahasa dan pola kalimat) dari materi ini.

Aturan:
${ATURAN_STRUKTUR}

Balas HANYA dengan teks bagian struktur di dalam satu blok kode (\`\`\`), tanpa penjelasan lain.

TEKS MATERI:
${isi}`;
// Perintah untuk Claude: membaca foto materi lalu menjawab dalam format yang dipahami aplikasi
const PROMPT_FOTO = `Saya guru bahasa Arab. Terlampir foto halaman materi pelajaran (bisa lebih dari satu foto; gabungkan sesuai urutan). Tolong:
1. Tulis ulang seluruh isi materi di foto secara rapi dan lengkap, sesuai urutan aslinya.
2. Kumpulkan semua kosakata (mufradat) bahasa Arab dari materi itu yang perlu dihafal murid.

Balas HANYA dengan satu blok kode JSON, tanpa penjelasan lain, berbentuk:
{"judul":"","materi":"","struktur":"","kosakata":[{"kata":"","jenis":"isim|fiil|harf","lain":"","mashdar":"","amr":"","jarr":"","arti":""}]}

Aturan "judul": judul singkat materi, sesuai judul di foto bila ada.

Aturan "materi":
- Teks Arab ditulis persis seperti di foto dan WAJIB berharakat lengkap (jika di foto tidak berharakat, beri harakat yang benar).
- Tepat di bawah setiap kalimat atau baris Arab, tulis terjemahan bahasa Indonesianya pada baris tersendiri yang diawali "> ".
- Gunakan "# " di awal baris untuk judul bagian, "- " untuk butir daftar, dan baris kosong di antara paragraf. Di dalam JSON, baris baru ditulis sebagai \\n.
- Penjelasan berbahasa Indonesia di foto ditulis apa adanya. Jangan menambahkan isi yang tidak ada di foto, kecuali terjemahan.

Aturan "struktur" (kaidah tata bahasa dan pola kalimat yang muncul di materi; di dalam JSON, baris baru ditulis sebagai \\n):
${ATURAN_STRUKTUR}

Aturan "kosakata":
- Masukkan setiap isim, fi'il, dan harf penting dari materi; jangan memasukkan kata yang sama dua kali, dan jangan memasukkan nama orang atau tempat.
- Semua teks Arab WAJIB berharakat lengkap pada setiap huruf (termasuk harakat akhir/tanwin untuk isim, misalnya كِتَابٌ).
- Jika isim: "kata" = bentuk mufrad (tunggal); "lain" = bentuk jamaknya (jika lebih dari satu pisahkan dengan " / "; jika memang tidak punya jamak, kosongkan). Jika di materi muncul bentuk jamak, tetap isi "kata" dengan mufradnya. "mashdar", "amr" dan "jarr" kosong.
- Jika fi'il: "kata" = fi'il madhi (walaupun di materi muncul dalam bentuk lain), "lain" = fi'il mudhari', "mashdar" = mashdarnya (jika lebih dari satu pisahkan " / "), "amr" = fi'il amr untuk mukhathab tunggal, misalnya اُكْتُبْ (kosongkan jika tidak memiliki bentuk amr).
- Huruf jarr: isi "jarr" HANYA jika di materi fi'il itu dipakai bersama huruf jarr yang mengubah artinya (misalnya رَغِبَ فِيْ); isi dengan huruf jarr itu saja, berharakat, dan "arti" = arti fi'il bersama huruf jarr tersebut. Selain itu kosongkan.
- Jika harf: "kata" = huruf itu berharakat, kolom lain kosong kecuali "arti".
- "arti" = arti bahasa Indonesia yang ringkas sesuai pemakaiannya di materi (boleh beberapa arti dipisah koma).`;

// ---------- isi bagian Struktur sebuah materi ----------
let TUJU_STRUKTUR = null;
function formStruktur(m) {
  if (!String(m.struktur || '').trim() && strukturMateri(m).bawaan) m = Object.assign({}, m, { struktur: strukturMateri(m).teks });
  bukaSheet(`<h2>🧩 Struktur: ${esc(m.judul || '')}</h2>
    <div class="step"><b>1</b><div class="g">Salin perintah untuk Claude. Teks materi ini sudah ikut di dalamnya.<br><button class="sm" id="sSalin" style="margin-top:6px">📋 Salin perintah</button></div></div>
    <div class="step"><b>2</b><div class="g">Buka aplikasi Claude, <b>tempel</b>, lalu kirim. Salin jawabannya dan tempel di bawah.<br><a class="btn o sm" href="https://claude.ai/new" target="_blank" rel="noopener" style="margin-top:6px">Buka Claude ↗</a></div></div>
    <label>Isi struktur <span class="mu">(bisa juga ditulis sendiri)</span></label>
    <textarea id="sTeks" dir="auto" style="min-height:200px" placeholder="# هٰذَا (isim isyarah dekat)&#10;Dipakai untuk menunjuk benda yang dekat.&#10;- هٰذَا + isim mudzakkar&#10;**هٰذَا** كِتَابٌ&#10;> Ini buku">${esc(m.struktur || '')}</textarea>
    <div class="mu">Tanda: <b># </b>judul · <b>- </b>butir · <b>&gt; </b>terjemahan · <b>**tebal**</b></div>
    <button class="o w100" id="sPrev" style="margin-top:8px">👁️ Lihat tampilan</button><div id="sPrevBox"></div>
    <button class="w100" id="sSimpan" style="margin-top:10px">💾 Simpan struktur</button>
    <button class="o w100" id="sBatal" style="margin-top:8px">Batal</button>`);
  const bersih = t => String(t || '').replace(/^\s*```[a-z]*\s*$/gim, '').trim();
  $('#sSalin').onclick = async () => toast(await salin(PROMPT_STRUKTUR(m.isi || '')) ? 'Perintah tersalin. Tempel di Claude.' : 'Gagal menyalin.');
  $('#sPrev').onclick = () => $('#sPrevBox').innerHTML = `<div class="c isi" style="margin-top:8px">${renderIsi(bersih($('#sTeks').value))}</div>`;
  $('#sBatal').onclick = tutupSheet;
  $('#sSimpan').onclick = async () => {
    const t = bersih($('#sTeks').value);
    try { await fb.db.collection('materi').doc(m.id).update({ struktur: t, tu: Date.now() }); m.struktur = t; tutupSheet(); toast('Struktur tersimpan'); viewMateriDetail(m.id); }
    catch (e) { toast(errTeks(e)); }
  };
}
// ---------- kata di teks materi yang ada di kamus ----------
// Kata di teks dicocokkan tanpa harakat, setelah awalan (و ف ب ك ل ال) dan akhiran kata ganti dilepas.
let IDXK = null, IDXK_SRC = null;
function indeksKata() {
  if (IDXK && IDXK_SRC === KATA) return IDXK;
  const idx = new Map(), tambah = (v, id, kuat) => String(v || '').split('/').forEach(x => {
    const k = norm(x).replace(/ا$/, ''); if (k.length < 2) return;
    if (!idx.has(k) || kuat) idx.set(k, id);
  });
  // Bentuk lain dulu, lalu bentuk utama (bentuk utama menang bila sama)
  KATA.forEach(w => { tambah(w.lain, w.id); tambah(w.mashdar, w.id); tambah(w.amr, w.id); });
  KATA.forEach(w => tambah(w.kata, w.id, true));
  IDXK = idx; IDXK_SRC = KATA; return idx;
}
const AWALAN = ['وال', 'فال', 'بال', 'كال', 'لل', 'ال', 'و', 'ف', 'ب', 'ك', 'ل', 'س'];
const AKHIRAN = ['هما', 'كما', 'هم', 'هن', 'كم', 'كن', 'نا', 'ها', 'ه', 'ك', 'ي', 'ون', 'ين', 'ان', 'وا', 'ت', 'ا'];
function cariKataTeks(kata) {
  const idx = indeksKata(), n = norm(kata);
  if (n.length < 2) return null;
  const coba = new Set();
  const dasar = [n];
  AWALAN.forEach(a => { if (n.startsWith(a) && n.length - a.length >= 2) dasar.push(n.slice(a.length)); });
  // sa- + mudhari' (سَأَذْهَبُ) dan awalan ganda (وَسَ، فَلِ)
  dasar.slice().forEach(d => AWALAN.forEach(a => { if (d.startsWith(a) && d.length - a.length >= 2 && a.length === 1) dasar.push(d.slice(1)); }));
  for (const d of dasar) {
    coba.add(d);
    AKHIRAN.forEach(a => { if (d.endsWith(a) && d.length - a.length >= 2) coba.add(d.slice(0, -a.length)); });
  }
  for (const c of [...coba]) {
    // ta marbuthah sebelum kata ganti: مَدْرَسَتُهُ → مدرست → مدرسه
    if (c.endsWith('ت')) coba.add(c.slice(0, -1) + 'ه');
    // fi'il mudhari' untuk orang lain: تَأْتِي / أَذْهَبُ / نَذْهَبُ → يأتي / يذهب
    if (/^[تان]/.test(c) && c.length >= 3) coba.add('ي' + c.slice(1));
    if (c.endsWith('ا')) coba.add(c.slice(0, -1));
  }
  for (const c of coba) { const k = c.replace(/ا$/, ''); if (idx.has(k)) return idx.get(k); }
  return null;
}
function tandaiKata(html) {
  if (!KATA.length) return html;
  return html.replace(/[\u0621-\u064A\u0671-\u06D3][\u0621-\u065F\u0670-\u06D3\u0640]*/g, k => {
    const id = cariKataTeks(k);
    return id ? `<span class="kw" data-kw="${esc(id)}">${k}</span>` : k;
  });
}
// Isi materi: "# judul", "- butir", "> terjemahan", **tebal**, baris kosong = paragraf baru
// Nama pembicara di awal baris percakapan, mis. "أَحْمَدُ: ..." atau "Ahmad: ..."
const RE_PEMBICARA = /^([^:：.!?؟،,]{1,24})[:：]\s+(.+)$/;
function renderIsi(t) {
  const fmt0 = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const fmtA = s => { const j = jenisBaris(s); return j === 'a' ? tandaiKata(fmt0(s)) : j === 'c' ? bungkusArab(fmt0(s)) : fmt0(s); };
  const kelas = s => jenisBaris(s) === 'a' ? 'pa' : '';
  const out = []; let ul = null;
  // Warna setiap pembicara: urutan kemunculan nama Arab; baris terjemahan memakai warna baris Arab sebelumnya
  const spk = {}; let akhir = -1;
  const fmt = (s, tr) => {
    const m = s.match(RE_PEMBICARA);
    if (!m || /^https?$/i.test(m[1].trim()) || m[1].trim().split(/\s+/).length > 3) { if (!tr) akhir = -1; return { h: fmtA(s), c: '' }; }
    let i;
    if (tr) i = akhir; else { const k = norm(m[1]) || m[1].trim(); if (!(k in spk)) spk[k] = Object.keys(spk).length % 4; i = akhir = spk[k]; }
    if (i < 0) return { h: fmtA(s), c: '' };
    return { h: `<b class="spk s${i}">${esc(m[1].trim())}:</b> ${fmtA(m[2])}`, c: ' bc' + i };
  };
  const tutup = () => { if (ul) { out.push(`<ul>${ul.join('')}</ul>`); ul = null; } };
  for (const raw of String(t || '').split('\n')) {
    const l = raw.trim();
    if (!l) { tutup(); continue; }
    let m;
    if ((m = l.match(/^#{1,3}\s+(.*)/))) { tutup(); akhir = -1; out.push(`<h3 dir="auto" class="${kelas(m[1]) ? 'pa ar' : ''}">${fmtA(m[1])}</h3>`); }
    else if ((m = l.match(/^[-•*]\s+(.*)/))) { (ul = ul || []).push(`<li dir="${kelas(m[1]) ? 'rtl' : 'ltr'}" class="${kelas(m[1])}">${fmtA(m[1])}</li>`); }
    else if ((m = l.match(/^>\s?(.*)/))) { tutup(); const f = fmt(m[1], true); out.push(`<p class="tr${f.c}" dir="auto">${f.h}</p>`); }
    else { tutup(); const f = kelas(l) ? fmt(l, false) : { h: fmtA(l), c: '' }; out.push(`<p dir="${kelas(l) ? 'rtl' : 'ltr'}" class="${kelas(l)}${f.c}">${f.h}</p>`); }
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
let KID = '', AKTIF = localStorage.getItem('arab-kelas') || '';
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
  // Data diperbarui: gambar ulang tanpa melompat ke atas halaman
  if (live) { const y = window.scrollY; live(); if (y) window.scrollTo(0, y); }
}
// ---------- ingat posisi terakhir (tab, halaman, latihan, gulir) ----------
// HP sering menutup aplikasi di latar belakang; saat dibuka lagi, pengguna kembali ke tempat semula.
let POS = null, posT = null;
function simpanPos() { try { if (POS) localStorage.setItem('arab-posisi', JSON.stringify(POS)); } catch (e) { } }
function ingat(v, id, q) {
  if (!ROLE) return;
  const sama = POS && POS.role === ROLE && POS.tab === curTab && POS.v === (v || null) && POS.id === (id || null);
  POS = { role: ROLE, tab: curTab, v: v || null, id: id || null, q: q || null, y: sama ? POS.y : 0, t: Date.now() };
  simpanPos();
}
window.addEventListener('scroll', () => { if (!POS) return; clearTimeout(posT); posT = setTimeout(() => { POS.y = Math.round(window.scrollY); POS.t = Date.now(); simpanPos(); }, 250); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && POS) { POS.y = Math.round(window.scrollY); POS.t = Date.now(); simpanPos(); } });
let sudahSentuh = false;
['touchstart', 'wheel', 'keydown'].forEach(e => window.addEventListener(e, () => { sudahSentuh = true; }, { passive: true }));
function pulihkan() {
  let p = null; try { p = JSON.parse(localStorage.getItem('arab-posisi') || 'null'); } catch (e) { }
  if (!p || p.role !== ROLE || Date.now() - (p.t || 0) > 12 * 3600e3 || !TABS.some(t => t.id === p.tab)) return keTab(TABS[0].id);
  keTab(p.tab);
  if (p.v === 'materi' && p.id) viewMateriDetail(p.id);
  else if (p.v === 'murid' && p.id) { let n = 0; const coba = () => { if (curTab !== 'murid' || live !== viewMuridList) return; if (muridById(p.id)) return viewMuridDetail(p.id); if (n++ < 30) setTimeout(coba, 200); }; coba(); }
  else if (p.v === 'dasar' && p.id) viewDasarDetail(p.id);
  else if (p.v === 'kuisH' && p.id) viewKuisHost(p.id);
  else if (p.v === 'kuisM' && p.id) viewKuisMurid(p.id);
  else if (p.v === 'lat' && p.q && p.q.soal && p.q.i < p.q.soal.length) { Q = p.q; tampilSoal(); }
  // Kembalikan posisi gulir setelah data selesai dimuat
  if (p.y > 0) { sudahSentuh = false; POS.y = p.y; [150, 500, 1000, 1800, 3000].forEach(ms => setTimeout(() => { if (!sudahSentuh && document.body.scrollHeight > p.y) window.scrollTo(0, p.y); }, ms)); }
}
function stopAll() { unsub.forEach(f => { try { f(); } catch (e) { } }); unsub = []; KUIS_AKTIF = []; KUIS_SELESAI = []; tutupKuis(); }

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
  curTab = t.id; live = null; tutupSheet(); stopSuara(); tutupKuis(); KAMUS_DARI = null; ingat();
  $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === t.id));
  t.f();
}
function judul() {
  if (ROLE === 'guru') {
    if (AKTIF && KELAS.length && !kelasById(AKTIF)) { AKTIF = ''; localStorage.removeItem('arab-kelas'); }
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
  AKTIF = k || ''; if (AKTIF) localStorage.setItem('arab-kelas', AKTIF); else localStorage.removeItem('arab-kelas');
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
  POS = null; try { localStorage.removeItem('arab-posisi'); } catch (e) { }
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
  unsub.push(db.collection('kuis').orderBy('t', 'desc').limit(100).onSnapshot(s => { KUIS = ambil(s); if (curTab === 'kuis' && !diKuis) segarkan(); }, () => { }));
  pasangNav([
    { id: 'materi', i: '📖', n: 'Materi', f: viewMateri },
    { id: 'kamus', i: '🔤', n: 'Kamus', f: viewKamus },
    { id: 'absen', i: '✅', n: 'Absensi', f: viewAbsen },
    { id: 'kuis', i: '🎮', n: 'Kuis', f: () => viewKuisGuru() },
    { id: 'murid', i: '👥', n: 'Murid', f: viewMuridList },
    { id: 'atur', i: '⚙️', n: 'Atur', f: viewAtur },
  ]);
  pulihkan();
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
  // Kuis bareng yang sedang dibuka guru untuk kelas ini
  unsub.push(db.collection('kuis').where('kid', '==', KID).where('aktif', '==', true).onSnapshot(s => {
    KUIS_AKTIF = ambil(s).sort((a, b) => b.t - a.t); banKuis(); if (curTab === 'latihan' && !diKuis && !Q && $('#lMulai')) viewLatihanAwal();
  }, () => { }));
  unsub.push(db.collection('kuis').where('kid', '==', KID).where('status', '==', 'selesai').onSnapshot(s => {
    KUIS_SELESAI = ambil(s).sort((a, b) => b.t - a.t); if (curTab === 'latihan' && !diKuis && !Q && $('#lMulai')) viewLatihanAwal();
  }, () => { }));
  pasangNav([
    { id: 'materi', i: '📖', n: 'Materi', f: viewMateri },
    { id: 'kamus', i: '🔤', n: 'Kamus', f: viewKamus },
    { id: 'latihan', i: '✏️', n: 'Latihan', f: () => viewLatihanAwal() },
    { id: 'progres', i: '📈', n: 'Progres', f: viewProgresSaya },
  ]);
  pulihkan();
}

// =================================================================
//                              MATERI
// =================================================================
let RUANG = localStorage.getItem('arab-ruang') || 'pel';
const ruangHtml = () => `<div class="seg ruang" id="mRuang" style="margin-bottom:12px"><button data-r="pel" class="${RUANG === 'pel' ? 'on' : ''}">📖 Pelajaran</button><button data-r="dasar" class="${RUANG === 'dasar' ? 'on' : ''}">🌱 Dasar Bahasa Arab</button></div>`;
function pasangRuang() { $$('#mRuang button').forEach(b => b.onclick = () => { RUANG = b.dataset.r; localStorage.setItem('arab-ruang', RUANG); viewMateri(); }); }
function viewMateri() {
  if (RUANG === 'dasar') return viewDasar();
  live = viewMateri; ingat();
  const list = materiTampil(), semuaK = ROLE === 'guru' && !AKTIF && KELAS.length > 1;
  // Guru: beri tahu bila ada materi yang tidak tampil karena pilihan kelas, atau materi tanpa kelas
  const tersembunyi = ROLE === 'guru' && AKTIF ? MATERI.length - list.length : 0;
  const tanpaKelas = ROLE === 'guru' ? MATERI.filter(m => !(m.kelas || []).some(k => kelasById(k))).length : 0;
  say(`${pengingatBayarHtml()}${ruangHtml()}${ROLE === 'murid' ? tugasHariIniHtml() : ''}${ROLE === 'guru' ? `<button class="o w100" id="mProgram" style="margin-bottom:8px">📅 Program belajar harian & pekanan</button><button class="w100" id="mFoto">📷 Tambah materi dari foto</button>
      <button class="o w100" id="mBaru" style="margin:8px 0 12px">✍️ Tulis materi sendiri</button>
      ${tersembunyi ? `<div class="c" style="border-color:var(--wn)"><div class="mu">Menampilkan materi <b>${esc(namaKelas(AKTIF))}</b> saja. ${tersembunyi} materi lain ada di kelas lain${tanpaKelas ? ' atau belum punya kelas' : ''}.</div><button class="o sm" id="mSemua" style="margin-top:6px">Tampilkan semua kelas</button></div>` : ''}
      ${!tersembunyi && tanpaKelas && KELAS.length ? `<div class="c" style="border-color:var(--wn)"><div class="mu">⚠️ ${tanpaKelas} materi belum punya kelas, sehingga <b>belum terlihat oleh murid</b>. Buka materinya → ✏️ Ubah → pilih kelas.</div></div>` : ''}` : ''}
    ${ROLE === 'guru' && list.length > 1 ? '<div class="mu" style="margin:0 2px 6px">Geser <b>⠿</b> ke atas/bawah untuk mengubah urutan materi.</div>' : ''}
    <div class="c" id="mList">${list.map(m => {
      const n = kataMateri(m.id).length;
      return `<div class="row" data-id="${m.id}"><div class="g"><b dir="auto">${esc(m.judul || 'Tanpa judul')}</b><div class="mu">${n} kosakata${m.urut != null ? ` · Pelajaran ${esc(m.urut)}` : ''}${ROLE === 'guru' && (semuaK || !(m.kelas || []).some(k => kelasById(k))) ? ' · ' + esc((m.kelas || []).map(namaKelas).filter(Boolean).join(', ') || '⚠️ belum ada kelas') : ''}</div></div>${ROLE === 'guru' && list.length > 1 ? '<span class="geser" title="Geser untuk mengubah urutan" aria-label="Geser untuk mengubah urutan">⠿</span>' : '<span class="mu">›</span>'}</div>`;
    }).join('') || `<div class="empty">${ROLE === 'guru' ? 'Belum ada materi. Ketuk <b>📷 Tambah materi dari foto</b>.' : 'Guru belum menambahkan materi.'}</div>`}</div>`);
  $$('#app .row[data-id]').forEach(r => r.onclick = e => { if (!e.target.closest('.geser')) viewMateriDetail(r.dataset.id); });
  if (ROLE === 'guru') pasangGeser($('#mList'), simpanUrutMateri);
  if (ROLE === 'guru') { $('#mFoto').onclick = () => viewImpor(); $('#mBaru').onclick = () => editMateri(null); if ($('#mSemua')) $('#mSemua').onclick = () => pilihKelas(''); $('#mProgram').onclick = () => viewProgram(); }
  pasangRuang(); pasangTugas();
}
// =================================================================
//                    DASAR BAHASA ARAB (ruang terpisah)
// =================================================================
const DASAR_ = () => window.DASAR || [];
const hasilDasar = id => ROLE === 'murid' ? HASIL.filter(h => h.sid === ME.sid && h.mid === 'dasar:' + id) : [];
function viewDasar() {
  live = viewDasar; ingat();
  const ds = DASAR_();
  say(`${ruangHtml()}<div class="c" style="background:linear-gradient(135deg,color-mix(in srgb,var(--gd) 18%,var(--card)),var(--card))"><h2>🌱 Dasar Bahasa Arab</h2>
      <div class="mu">Pondasi untuk pemula: huruf, harakat, jenis kata, kata ganti, kata tanya, dan ungkapan sehari-hari. Pelajari berurutan, satu bagian sehari cukup. Setiap bagian punya kuis singkat.</div>
      ${ROLE === 'murid' ? `<div class="bar" style="margin-top:8px"><i style="width:${ds.length ? ds.filter(d => hasilDasar(d.id).length).length / ds.length * 100 : 0}%"></i></div><div class="mu">${ds.filter(d => hasilDasar(d.id).length).length} dari ${ds.length} bagian selesai</div>` : ''}</div>
    <div class="c">${ds.map((d, i) => { const h = hasilDasar(d.id), best = h.length ? Math.max(...h.map(x => x.nilai)) : null;
      return `<div class="row" data-d="${d.id}"><div class="ikon f0">${esc(d.ikon)}</div><div class="g"><b>${i + 1}. ${esc(d.judul)}</b><div class="mu">${esc(d.pengantar).slice(0, 70)}…</div></div>${best != null ? `<span class="tag ok">✓ ${best}</span>` : '<span class="mu">›</span>'}</div>`; }).join('')}</div>`);
  pasangRuang();
  $$('[data-d]').forEach(r => r.onclick = () => viewDasarDetail(r.dataset.d));
}
function viewDasarDetail(id) {
  const ds = DASAR_(), i = ds.findIndex(d => d.id === id), d = ds[i]; if (!d) return viewDasar();
  live = () => viewDasarDetail(id); ingat('dasar', id);
  say(`<button class="o sm" id="back">‹ Dasar Bahasa Arab</button>
    <h2 style="margin-top:10px">${esc(d.ikon)} ${esc(d.judul)}</h2><div class="mu" style="margin-bottom:8px">${esc(d.pengantar)} 🔊 Ketuk baris Arab untuk mendengar.</div>
    <div class="c isi">${renderIsi(d.isi)}</div>
    ${(d.latih || []).length >= 4 ? '<button class="w100" id="dKuis">✏️ Kuis singkat</button>' : ''}
    <div class="r" style="margin-top:8px">${i > 0 ? '<button class="o" id="dPrev">‹ Sebelumnya</button>' : ''}${i < ds.length - 1 ? '<button class="o" id="dNext">Berikutnya ›</button>' : ''}</div>`);
  $('#back').onclick = () => viewDasar();
  if ($('#dKuis')) $('#dKuis').onclick = () => kuisDasar(d);
  if ($('#dPrev')) $('#dPrev').onclick = () => viewDasarDetail(ds[i - 1].id);
  if ($('#dNext')) $('#dNext').onclick = () => viewDasarDetail(ds[i + 1].id);
}
function kuisDasar(d) {
  live = null; ingat();
  const L = d.latih, soal = acak(L).slice(0, Math.min(8, L.length)).map(([ar, arti]) => {
    const lain = acak(L.filter(x => x[1] !== arti).map(x => x[1])).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
    return { ar, opsi: acak([arti, ...lain]), jawab: arti };
  });
  const st = { i: 0, benar: 0 };
  const tampil = () => {
    const q = soal[st.i];
    if (!q) return akhir();
    say(`<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${st.i / soal.length * 100}%"></i></div><span class="f0 mu">${st.i + 1}/${soal.length}</span><button class="o sm f0" id="qStop">Berhenti</button></div>
      <div class="soal"><div class="mu">${esc(d.judul)} · Apa bacaan / artinya?</div><div class="q ar">${esc(q.ar)}</div>${tombolUcap(q.ar)}</div>
      <div class="opsi" id="qOpsi">${q.opsi.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="qInfo"></div>`);
    $('#qStop').onclick = () => viewDasarDetail(d.id);
    $$('#qOpsi button').forEach(b => b.onclick = () => {
      const ok = q.opsi[+b.dataset.i] === q.jawab; if (ok) st.benar++;
      $$('#qOpsi button').forEach(x => { x.disabled = true; x.style.opacity = 1; if (q.opsi[+x.dataset.i] === q.jawab) x.classList.add('benar'); });
      if (!ok) b.classList.add('salah');
      bunyi(ok ? 'benar' : 'salah');
      $('#qInfo').innerHTML = `<button class="w100" id="qLanjut" style="margin-top:10px">${st.i + 1 < soal.length ? 'Lanjut →' : 'Lihat hasil'}</button>`;
      $('#qLanjut').onclick = () => { st.i++; tampil(); };
    });
  };
  const akhir = async () => {
    const nilai = Math.round(st.benar / soal.length * 100);
    setTimeout(() => bunyi('selesai'), 300);
    say(`<div class="c" style="text-align:center"><div class="mu">🌱 ${esc(d.judul)}</div><div style="font-size:56px;font-weight:800;color:var(--p)">${nilai}</div><div>${st.benar} dari ${soal.length} benar</div>
      <div class="mu" id="qSimpan" style="margin-top:6px">${ROLE === 'murid' ? 'Menyimpan hasil…' : 'Mode coba guru: hasil tidak disimpan.'}</div></div>
      <div class="r"><button class="o" id="dUlang">🔁 Ulangi</button><button id="dKembali">Kembali ke materi</button></div>`);
    $('#dUlang').onclick = () => kuisDasar(d); $('#dKembali').onclick = () => viewDasarDetail(d.id);
    if (ROLE !== 'murid') return;
    const data = { sid: ME.sid, uid: ME.uid, t: Date.now(), mode: 'dasar', sumber: 'Dasar: ' + d.judul, benar: st.benar, total: soal.length, nilai, salah: [], mid: 'dasar:' + d.id };
    try { try { await fb.db.collection('hasil').doc().set(data); } catch (e) { delete data.mid; await fb.db.collection('hasil').doc().set(data); } if ($('#qSimpan')) $('#qSimpan').textContent = 'Hasil tersimpan ✓'; }
    catch (e) { if ($('#qSimpan')) $('#qSimpan').textContent = 'Gagal menyimpan: ' + errTeks(e); }
  };
  tampil();
}

// =================================================================
//          PROGRAM BELAJAR HARIAN & PEKANAN (disusun untuk ibu-ibu)
// =================================================================
// kelas.program = { aktif, mulai:'YYYY-MM-DD', bab:[mid,...] (satu bab per pekan), hari:[7 jenis tugas], menit }
const TUGAS = {
  baca: { i: '📖', n: 'Baca & dengarkan percakapan', d: 'Buka materi, ketuk setiap kalimat untuk mendengar, ikuti pelan-pelan.' },
  kartu: { i: '🃏', n: 'Hafalan kartu kosakata', d: 'Kenali kosakata pelajaran pekan ini dengan kartu hafalan.' },
  tebak: { i: '🔤', n: 'Latihan kosakata', d: 'Tebak arti dan tebak kata Arab dari pelajaran pekan ini.' },
  kalimat: { i: '🧩', n: 'Lengkapi kalimat', d: 'Isi kata yang hilang dalam kalimat percakapan.' },
  bicara: { i: '🗣️', n: 'Latihan bicara', d: 'Peragakan percakapan dengan suara.' },
  struktur: { i: '📐', n: 'Pelajari struktur', d: 'Baca bagian struktur (pola kalimat) pelajaran pekan ini.' },
  ulang: { i: '🔁', n: 'Murajaah & dasar', d: 'Ulangi kata yang belum hafal, lalu satu bagian Dasar Bahasa Arab.' },
  libur: { i: '🌙', n: 'Libur / istirahat', d: 'Tidak ada tugas. Boleh dengarkan ulang percakapan.' },
};
const HARIAN_BAWAAN = ['baca', 'kartu', 'tebak', 'kalimat', 'bicara', 'struktur', 'ulang'];
const tglDari = t => tglStr(new Date(t));
const selisihHari = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / HARI_MS);
const tambahHari = (a, n) => { const d = new Date(a + 'T12:00:00'); d.setDate(d.getDate() + n); return tglStr(d); };
function programKelas(kid) { const k = kelasById(kid); return k && k.program && k.program.aktif ? k.program : null; }
// Posisi hari ini dalam program: pekan ke-w (0..), hari ke-h (0..6)
function posisiProgram(pr, tgl) {
  const n = selisihHari(pr.mulai, tgl || today());
  if (n < 0) return { belum: true, n };
  const w = Math.floor(n / 7), h = n % 7;
  return { w, h, n, mid: (pr.bab || [])[w] || null, selesai: w >= (pr.bab || []).length, awalPekan: tambahHari(pr.mulai, w * 7) };
}
function tugasSelesai(sid, tugas, mid, tgl) {
  const hs = HASIL.filter(h => h.sid === sid && tglDari(h.t) === tgl), b = (PROG[sid] || {}).b || {};
  const dibaca = key => String((b[key] || [])[2] || '').split(',').includes(tgl);
  const m = MATERI.find(x => x.id === mid);
  const milik = h => h.mid ? h.mid === mid : m && String(h.sumber || '').startsWith(String(m.judul || '').trim());
  switch (tugas) {
    case 'baca': return dibaca(mid);
    case 'struktur': return dibaca('s:' + mid);
    case 'kartu': return hs.some(h => h.mode === 'kartu' && milik(h));
    case 'tebak': return hs.some(h => ['campur', 'arti', 'kata', 'lain', 'mashdar', 'amr'].includes(h.mode) && milik(h));
    case 'kalimat': return hs.some(h => h.mode === 'kalimat' && milik(h));
    case 'bicara': return hs.some(h => h.mode === 'bicara' && milik(h));
    case 'ulang': return hs.some(h => h.mode === 'dasar' || String(h.sumber || '').startsWith('Kata yang belum hafal'));
    case 'libur': return true;
  }
  return false;
}
// Kotak 7 hari pekan berjalan untuk satu murid
function pekanMurid(sid, pr, pos) {
  return Array.from({ length: 7 }, (_, h) => {
    const tgl = tambahHari(pos.awalPekan, h), tugas = (pr.hari || HARIAN_BAWAAN)[h];
    const nanti = tgl > today();
    return { tgl, tugas, nanti, ok: !nanti && pos.mid && tugasSelesai(sid, tugas, pos.mid, tgl), kini: tgl === today() };
  });
}
const kotakPekanHtml = hs => `<div class="pekan">${hs.map((x, i) => `<span class="${x.kini ? 'kini ' : ''}${x.ok ? 'ok' : x.nanti ? 'nanti' : 'no'}" title="${HARI[new Date(x.tgl + 'T12:00:00').getDay()]} · ${TUGAS[x.tugas].n}">${x.ok ? '✓' : TUGAS[x.tugas].i}<small>${i + 1}</small></span>`).join('')}</div>`;
function tugasHariIniHtml() {
  const pr = programKelas(KID); if (!pr) return '';
  const pos = posisiProgram(pr);
  if (pos.belum) return `<div class="c tugas"><h2>📅 Program belajar</h2><div class="mu">Program dimulai ${fmtTgl(pr.mulai)}. Sampai jumpa! 🤲</div></div>`;
  if (pos.selesai || !pos.mid) return `<div class="c tugas"><h2>📅 Program belajar</h2><div class="mu">Alhamdulillah, semua pelajaran program sudah dilalui 🎉. Teruskan murajaah di Latihan dan Dasar Bahasa Arab.</div></div>`;
  const m = MATERI.find(x => x.id === pos.mid), tugas = (pr.hari || HARIAN_BAWAAN)[pos.h], T = TUGAS[tugas];
  const ok = tugasSelesai(ME.sid, tugas, pos.mid, today()), cek = m ? cekBab(ME.sid, m, HASIL.filter(h => h.sid === ME.sid)) : null;
  const hs = pekanMurid(ME.sid, pr, pos);
  const dasar = DASAR_()[pos.w % Math.max(DASAR_().length, 1)];
  return `<div class="c tugas"><div class="r" style="align-items:center"><h2 class="g" style="margin:0">📅 Tugas hari ini</h2><span class="f0 mu">Pekan ${pos.w + 1} · hari ${pos.h + 1}</span></div>
      <div class="mu" style="margin:2px 0 8px">${esc(m ? m.judul : 'Pelajaran')} · ± ${pr.menit || 10} menit</div>
      <div class="tg ${ok ? 'ok' : ''}"><div class="ikon">${ok ? '✅' : T.i}</div><div class="g"><b>${T.n}</b><div class="mu">${T.d}${tugas === 'ulang' && dasar ? ` Dasar pekan ini: <b>${esc(dasar.judul)}</b>.` : ''}</div></div>
        ${tugas !== 'libur' ? `<button class="${ok ? 'o ' : ''}sm f0" id="tMulai">${ok ? 'Ulangi' : 'Mulai'}</button>` : ''}</div>
      ${ok && tugas !== 'libur' ? '<div class="mu" style="margin-top:6px">MasyaAllah, tugas hari ini selesai! 🌟</div>' : ''}
      <label style="margin-top:10px">Pekan ini</label>${kotakPekanHtml(hs)}
      ${cek ? `<label>Target pekan: tuntas ${esc(m.judul)}</label><div class="cek">${CEK.map(([k, e, n]) => cek.ada[k] ? `<span class="${cek.c[k] ? 'ya' : ''}">${e} ${n}${cek.c[k] ? ' ✓' : ''}</span>` : '').join('')}</div>
        <div class="mu" style="margin-top:4px">🔤 Kosakata hafal ${cek.hafal}/${cek.kata}</div>` : ''}
    </div>`;
}
function jalankanTugas(tugas, mid) {
  const keLat = () => { curTab = 'latihan'; $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === 'latihan')); };
  if (tugas === 'baca') return viewMateriDetail(mid);
  if (tugas === 'struktur') { TUJU_STRUKTUR = mid; return viewMateriDetail(mid); }
  if (tugas === 'ulang') { const pr = programKelas(KID), pos = posisiProgram(pr), d = DASAR_()[pos.w % Math.max(DASAR_().length, 1)];
    const p = prog(ME.sid); if (kataTampil().filter(w => !dikuasai(p[w.id])).length >= 4) { keLat(); LAT.sumber = 'belum'; LAT.tipe = 'campur'; LAT.n = 10; return mulaiLatihan(); }
    RUANG = 'dasar'; return d ? viewDasarDetail(d.id) : viewDasar(); }
  keLat(); LAT.sumber = 'm:' + mid; LAT.n = 10;
  if (tugas === 'kartu') LAT.tipe = 'kartu';
  else if (tugas === 'tebak') LAT.tipe = 'campur';
  else if (tugas === 'kalimat') LAT.tipe = 'kalimat';
  else if (tugas === 'bicara') { LAT.tipe = 'bicara'; return pilihPeran(mid); }
  mulaiLatihan();
}
function pasangTugas() {
  if (!$('#tMulai')) return;
  const pr = programKelas(KID), pos = posisiProgram(pr);
  $('#tMulai').onclick = () => jalankanTugas((pr.hari || HARIAN_BAWAAN)[pos.h], pos.mid);
}
// Guru: atur program & lihat laporan pekan
function viewProgram() {
  live = viewProgram; ingat();
  if (!AKTIF) {
    say(`<button class="o sm" id="back">‹ Materi</button><h2 style="margin-top:10px">📅 Program belajar</h2><div class="c"><div class="mu">Pilih kelas dulu. Setiap kelas punya program sendiri.</div>${urutKelas().map(k => `<div class="row" data-k="${k.id}"><div class="g"><b>${esc(k.nama)}</b><div class="mu">${k.program && k.program.aktif ? 'Program berjalan sejak ' + fmtTgl(k.program.mulai) : 'Belum ada program'}</div></div><span class="mu">›</span></div>`).join('') || '<div class="empty">Belum ada kelas.</div>'}</div>`);
    $('#back').onclick = () => keTab('materi');
    $$('[data-k]').forEach(r => r.onclick = () => { pilihKelas(r.dataset.k); viewProgram(); });
    return;
  }
  const k = kelasById(AKTIF) || {}, pr0 = k.program || {};
  const mats = materiTampil();
  const P = { mulai: pr0.mulai || today(), bab: (pr0.bab || []).filter(id => mats.some(m => m.id === id)), hari: (pr0.hari || HARIAN_BAWAAN).slice(0, 7), menit: pr0.menit || 10 };
  if (!pr0.bab) P.bab = mats.map(m => m.id);
  const aktif = !!pr0.aktif, pos = aktif ? posisiProgram(pr0) : null;
  const ms = muridUntuk(AKTIF);
  const laporan = aktif && pos && !pos.belum && pos.mid ? ms.map(x => ({ x, hs: pekanMurid(x.id, pr0, pos), cek: cekBab(x.id, MATERI.find(m => m.id === pos.mid) || {}, HASIL.filter(h => h.sid === x.id)) })) : [];
  say(`<button class="o sm" id="back">‹ Materi</button><h2 style="margin-top:10px">📅 Program belajar · ${esc(k.nama || '')}</h2>
    ${aktif && pos ? `<div class="c"><h2>📊 Pekan ini</h2>
      ${pos.belum ? `<div class="mu">Program dimulai ${fmtTgl(pr0.mulai)}.</div>` : pos.selesai || !pos.mid ? '<div class="mu">Semua bab program sudah dilalui. Tambahkan bab atau buat program baru.</div>' : `
      <div class="mu">Pekan ${pos.w + 1}: <b>${esc((MATERI.find(m => m.id === pos.mid) || {}).judul || '')}</b> · hari ${pos.h + 1} (${TUGAS[P.hari[pos.h]].i} ${TUGAS[P.hari[pos.h]].n})</div>
      <div class="mu" style="margin:4px 0 8px">${laporan.filter(r => r.hs.find(h => h.kini).ok).length} dari ${laporan.length} murid sudah mengerjakan tugas hari ini</div>
      ${laporan.map(r => `<div class="row" data-id="${r.x.id}" style="flex-wrap:wrap"><div class="g" style="min-width:110px"><b>${esc(r.x.nama)}</b><div class="mu">${r.hs.filter(h => h.ok && h.tugas !== 'libur').length}/${r.hs.filter(h => !h.nanti && h.tugas !== 'libur').length} hari · bab ${r.cek.jumlahCek}/${r.cek.jumlahAda}</div></div>${kotakPekanHtml(r.hs)}</div>`).join('') || '<div class="empty">Belum ada murid.</div>'}
      <button class="o w100" id="pWa" style="margin-top:8px">📲 Bagikan laporan pekan ke WhatsApp</button>`}</div>` : ''}
    <div class="c"><h2>⚙️ Pengaturan program</h2>
      <div class="mu">Disusun untuk ibu-ibu: <b>${P.menit} menit sehari</b>, <b>satu pelajaran per pekan</b>, dengan tugas harian yang berganti-ganti (membaca, menghafal, berbicara, struktur, murajaah). Ada hari libur bila perlu.</div>
      <label>Tanggal mulai (hari ke-1)</label><input type="date" id="pMulai" value="${P.mulai}">
      <label>Waktu belajar sehari</label><div class="chips" id="pMenit">${[10, 15, 20, 30].map(n => `<button data-v="${n}" class="${n === P.menit ? 'on' : ''}">${n} menit</button>`).join('')}</div>
      <label>Tugas harian setiap pekan</label>
      ${P.hari.map((t, i) => `<div class="r" style="align-items:center;margin-top:4px"><span class="f0 mu" style="width:56px">Hari ${i + 1}</span><select data-h="${i}">${Object.entries(TUGAS).map(([v, x]) => `<option value="${v}" ${v === t ? 'selected' : ''}>${x.i} ${x.n}</option>`).join('')}</select></div>`).join('')}
      <label>Urutan pelajaran (satu per pekan)</label>
      <div class="mu" style="margin-bottom:4px">Centang pelajaran yang masuk program.</div>
      <div id="pBab">${mats.map(m => { const i = P.bab.indexOf(m.id); return `<label class="ckrow"><input type="checkbox" data-m="${m.id}" ${i >= 0 ? 'checked' : ''}><span class="g">${esc(m.judul)}</span><span class="mu f0">${i >= 0 ? 'Pekan ' + (i + 1) : ''}</span></label>`; }).join('') || '<div class="empty">Belum ada materi untuk kelas ini.</div>'}</div>
      <div class="mu" id="pRingkas" style="margin-top:6px"></div>
      <button class="w100" id="pSimpan" style="margin-top:12px">${aktif ? 'Simpan perubahan' : '▶️ Mulai program'}</button>
      ${aktif ? '<button class="o w100" id="pStop" style="margin-top:8px;color:var(--rd)">⏹ Hentikan program</button>' : ''}</div>`);
  $('#back').onclick = () => keTab('materi');
  $$('[data-id]').forEach(r => r.onclick = () => { keTab('murid'); viewMuridDetail(r.dataset.id); });
  const ringkas = () => { const n = P.bab.length; $('#pRingkas').textContent = n ? `${n} pelajaran = ${n} pekan, selesai sekitar ${fmtTgl(tambahHari($('#pMulai').value || today(), n * 7 - 1))}.` : 'Belum ada pelajaran dipilih.'; };
  ringkas();
  $('#pMulai').onchange = ringkas;
  $$('#pMenit button').forEach(b => b.onclick = () => { P.menit = +b.dataset.v; $$('#pMenit button').forEach(x => x.classList.toggle('on', x === b)); });
  $$('select[data-h]').forEach(sl => sl.onchange = () => { P.hari[+sl.dataset.h] = sl.value; });
  $$('#pBab input').forEach(c => c.onchange = () => { P.bab = mats.filter(m => $(`#pBab input[data-m="${m.id}"]`).checked).map(m => m.id); $$('#pBab label').forEach(l => { const id = l.querySelector('input').dataset.m, i = P.bab.indexOf(id); l.querySelector('.f0').textContent = i >= 0 ? 'Pekan ' + (i + 1) : ''; }); ringkas(); });
  $('#pSimpan').onclick = async () => {
    if (!P.bab.length) return toast('Pilih minimal satu pelajaran');
    const program = { aktif: true, mulai: $('#pMulai').value || today(), bab: P.bab, hari: P.hari, menit: P.menit };
    try { await fb.db.collection('kelas').doc(AKTIF).set({ program }, { merge: true }); toast(aktif ? 'Program disimpan' : 'Program dimulai'); } catch (e) { toast(errTeks(e)); }
  };
  if ($('#pStop')) $('#pStop').onclick = async () => { if (!confirm('Hentikan program untuk kelas ini? Tugas harian tidak tampil lagi di HP murid.')) return; try { await fb.db.collection('kelas').doc(AKTIF).set({ program: Object.assign({}, pr0, { aktif: false }) }, { merge: true }); toast('Program dihentikan'); } catch (e) { toast(errTeks(e)); } };
  if ($('#pWa')) $('#pWa').onclick = () => {
    const m = MATERI.find(x => x.id === pos.mid) || {};
    bukaWA(`*📅 Laporan pekan ${pos.w + 1} · ${k.nama}*\n${m.judul || ''}\n\n` + laporan.map(r => `${r.x.nama}: ${r.hs.map(h => h.nanti ? '▫️' : h.ok ? '✅' : '⬜').join('')} (${r.hs.filter(h => h.ok && h.tugas !== 'libur').length} hari)`).join('\n') + `\n\nHari 1–7: ${P.hari.map(t => TUGAS[t].i).join(' ')}`);
  };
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
// Murid membuka materi: dicatat di progres.b[mid] = [jumlah dibuka, waktu terakhir]
const CATAT_BACA = {};
function catatBaca(mid) {
  if (ROLE !== 'murid' || !ME.sid || CATAT_BACA[mid] && Date.now() - CATAT_BACA[mid] < 30 * 60000) return;
  CATAT_BACA[mid] = Date.now();
  const lama = ((PROG[ME.sid] || {}).b || {})[mid] || [0, 0, ''];
  const hari = [...new Set([today(), ...String(lama[2] || '').split(',').filter(Boolean)])].slice(0, 40).join(',');
  const nilai = [lama[0] + 1, Date.now(), hari];
  PROG[ME.sid] = PROG[ME.sid] || {}; PROG[ME.sid].b = Object.assign({}, PROG[ME.sid].b, { [mid]: nilai });
  fb.db.collection('progres').doc(ME.sid).set({ b: { [mid]: nilai }, t: Date.now() }, { merge: true }).catch(() => { });
}
// Struktur bawaan untuk Pelajaran 17, 18, 24 bila guru belum mengisinya
function nomorPelajaran(m) { const x = String(m.judul || '').match(/pelajaran\s*(\d+)/i); return x ? +x[1] : null; }
function strukturMateri(m) {
  if (String(m.struktur || '').trim()) return { teks: m.struktur, bawaan: false };
  const b = (window.STRUKTUR_BAWAAN || {})[nomorPelajaran(m)];
  return b ? { teks: b, bawaan: true } : { teks: '', bawaan: false };
}
function viewMateriDetail(id) {
  live = () => viewMateriDetail(id); ingat('materi', id);
  const m = MATERI.find(x => x.id === id);
  if (m) catatBaca(id);
  // Materi baru mungkin belum sampai dari database: tunggu sebentar
  if (!m) { say('<button class="o sm" id="back">‹ Daftar materi</button><div class="empty">Memuat materi…</div>'); $('#back').onclick = () => { live = viewMateri; viewMateri(); }; return; }
  const kata = kataMateri(id);
  say(`<button class="o sm" id="back">‹ Daftar materi</button>
    <h2 dir="auto" style="margin-top:10px">${esc(m.judul || 'Tanpa judul')}</h2>
    ${ROLE === 'guru' ? `<div class="r" style="margin-bottom:10px"><button class="o sm" id="mEdit">✏️ Ubah</button><button class="o sm" id="mTambah">📷 Tambah dari foto</button></div>` : ''}
    <div class="mu" style="margin-bottom:4px">🔊 Ketuk kalimat Arab untuk mendengar pengucapannya. Ketuk sebuah kata untuk membuka artinya di kamus.</div>
    <div class="c isi">${renderIsi(m.isi)}</div>${infoSuaraHtml()}
    ${strukturMateri(m).teks ? `<div class="c" id="mStrKartu"><h2>🧩 Struktur</h2>${strukturMateri(m).bawaan && ROLE === 'guru' ? '<div class="mu" style="margin-bottom:6px">Struktur bawaan aplikasi untuk pelajaran ini (sudah terlihat oleh murid). Ketuk ✏️ untuk mengubah atau menyimpannya.</div>' : ''}<div class="isi">${renderIsi(strukturMateri(m).teks)}</div>${ROLE === 'guru' ? '<button class="o sm" id="mStr" style="margin-top:6px">✏️ Ubah struktur</button>' : ''}</div>`
      : ROLE === 'guru' ? `<div class="c"><h2>🧩 Struktur</h2><div class="mu">Belum ada penjelasan struktur (kaidah & pola kalimat) untuk materi ini.</div><button class="w100" id="mStr" style="margin-top:8px">+ Tambah struktur</button></div>` : ''}
    ${videoMateri(m).length || ROLE === 'guru' ? `<div class="c"><h2>🎬 Video (${videoMateri(m).length})</h2>
      <div id="mVid">${videoMateri(m).map(videoHtml).join('') || '<div class="mu">Belum ada video untuk materi ini.</div>'}</div>
      ${ROLE === 'guru' ? '<div id="mVidForm"></div><button class="o w100" id="mVidBaru" style="margin-top:8px">+ Tambah video (link YouTube)</button>' : ''}</div>` : ''}
    <div class="c"><h2>Kosakata materi ini (${kata.length})</h2>
      ${kata.length >= 4 ? `<button class="w100" id="mLat" style="margin-bottom:8px">✏️ Latihan kosakata materi ini</button>` : ''}
      <div class="r" style="margin-bottom:8px">${soalKalimat('m:' + id).length && KATA.length >= 4 ? '<button class="o" id="mKal">🧩 Lengkapi kalimat</button>' : ''}${kalimatMateri(m).filter(k => k.nama).length >= 2 ? '<button class="o" id="mBicara">🗣️ Latihan bicara</button>' : ''}</div>
      <div id="mKata">${daftarKataHtml(kata, ROLE === 'murid' ? ME.sid : null)}</div></div>`);
  $('#back').onclick = () => { live = viewMateri; viewMateri(); };
  pasangKlikKata('#mKata');
  // Struktur terlihat di layar = sudah dipelajari (untuk tugas harian)
  if (ROLE === 'murid' && $('#mStrKartu') && window.IntersectionObserver) {
    const ob = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { catatBaca('s:' + id); ob.disconnect(); } }, { threshold: .3 });
    ob.observe($('#mStrKartu'));
  }
  if (TUJU_STRUKTUR === id && $('#mStrKartu')) { TUJU_STRUKTUR = null; setTimeout(() => $('#mStrKartu').scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); }
  const keLatihan = () => { curTab = 'latihan'; $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === 'latihan')); };
  if ($('#mKal')) $('#mKal').onclick = () => { keLatihan(); LAT.sumber = 'm:' + id; LAT.tipe = 'kalimat'; mulaiLatihan(); };
  if ($('#mBicara')) $('#mBicara').onclick = () => { keLatihan(); LAT.sumber = 'm:' + id; LAT.tipe = 'bicara'; pilihPeran(id); };
  if ($('#mLat')) $('#mLat').onclick = () => { if (ROLE === 'murid') { curTab = 'latihan'; $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === 'latihan')); } viewLatihanAwal({ sumber: 'm:' + id }); };
  if (ROLE === 'guru') {
    $('#mEdit').onclick = () => editMateri(m); $('#mTambah').onclick = () => viewImpor(id);
    $('#mStr').onclick = () => formStruktur(m);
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
    <label>Nomor pelajaran (untuk urutan, boleh kosong)</label><input id="eUrut" type="number" inputmode="numeric" value="${esc(m && m.urut != null ? m.urut : '')}">
    <label>Isi materi</label><textarea id="eIsi" dir="auto" style="min-height:260px">${esc(m ? m.isi : '')}</textarea>
    <div class="mu">Tanda: <b># </b>judul bagian · <b>- </b>butir daftar · <b>&gt; </b>terjemahan · <b>**tebal**</b></div>
    <label>🧩 Struktur (kaidah & pola kalimat, boleh kosong)</label><textarea id="eStr" dir="auto" style="min-height:160px">${esc(m ? m.struktur || '' : '')}</textarea>
    <div class="mu">Tanda sama seperti isi materi.</div>
    <button class="o w100" id="ePrev" style="margin-top:8px">👁️ Lihat tampilan</button>
    <div id="ePrevBox"></div>
    <button class="w100" id="eSimpan" style="margin-top:10px">Simpan</button>
    ${m ? '<button class="d w100" id="eHapus" style="margin-top:8px">Hapus materi</button>' : ''}
    <button class="o w100" id="eBatal" style="margin-top:8px">Batal</button>`);
  $$('#eKelas button').forEach(b => b.onclick = () => b.classList.toggle('on'));
  $('#ePrev').onclick = () => $('#ePrevBox').innerHTML = `<div class="c isi" style="margin-top:8px">${renderIsi($('#eIsi').value)}</div>${$('#eStr').value.trim() ? `<div class="c isi"><h2>🧩 Struktur</h2>${renderIsi($('#eStr').value)}</div>` : ''}`;
  $('#eBatal').onclick = () => m ? viewMateriDetail(m.id) : viewMateri();
  $('#eSimpan').onclick = async () => {
    const judulM = $('#eJudul').value.trim(), u = $('#eUrut').value.trim();
    if (!judulM) return toast('Isi judul');
    const kelas = $$('#eKelas button.on').map(b => b.dataset.k);
    if (!kelas.length) return toast('Pilih minimal satu kelas');
    const data = { judul: judulM, isi: $('#eIsi').value, struktur: $('#eStr').value.trim(), urut: u === '' ? null : Number(u), kelas, tu: Date.now() };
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

// ---------- materi dari foto (lewat Claude) ----------
let IMPOR = null;
function viewImpor(midTujuan) {
  live = null;
  say(`<button class="o sm" id="back">‹ Kembali</button>
    <h2 style="margin-top:10px">📷 Materi dari foto</h2>
    <div class="c">
      <div class="step"><b>1</b><div class="g">Salin perintah untuk Claude.<br><button class="sm" id="iSalin" style="margin-top:6px">📋 Salin perintah</button></div></div>
      <div class="step"><b>2</b><div class="g">Buka aplikasi Claude, <b>tempel</b> perintah itu, <b>lampirkan foto</b> halaman materi (boleh beberapa foto), lalu kirim.<br><a class="btn o sm" href="https://claude.ai/new" target="_blank" rel="noopener" style="margin-top:6px">Buka Claude ↗</a></div></div>
      <div class="step"><b>3</b><div class="g">Setelah Claude selesai menjawab, salin <b>seluruh</b> jawabannya (tombol salin di bawah jawaban), lalu tempel di sini.</div></div>
      <textarea id="iTeks" placeholder="Tempel jawaban Claude di sini…" style="min-height:140px"></textarea>
      <div id="iMsg" style="color:var(--rd);font-size:13px;margin-top:6px"></div>
      <button class="w100" id="iCek" style="margin-top:8px">Periksa hasil</button>
    </div>
    <details><summary>Lihat isi perintah</summary><pre style="white-space:pre-wrap;font-size:12px" class="mu">${esc(PROMPT_FOTO)}</pre></details>`);
  $('#back').onclick = () => midTujuan ? viewMateriDetail(midTujuan) : viewMateri();
  $('#iSalin').onclick = async () => toast(await salin(PROMPT_FOTO) ? 'Perintah tersalin. Tempel di Claude.' : 'Gagal menyalin. Buka "Lihat isi perintah" lalu salin manual.');
  $('#iCek').onclick = () => {
    const t = $('#iTeks').value; let j;
    try { const a = t.indexOf('{'), b = t.lastIndexOf('}'); j = JSON.parse(t.slice(a, b + 1)); }
    catch (e) { $('#iMsg').textContent = 'Jawaban tidak terbaca. Pastikan menyalin seluruh jawaban Claude (termasuk tanda { di awal dan } di akhir).'; return; }
    const seen = new Set(), kata = [];
    for (const r of Array.isArray(j.kosakata) ? j.kosakata : []) {
      const w = rapikanKata(r); if (!w.kata || seen.has(w.id)) continue; seen.add(w.id);
      w.ada = cariSama(w, KATA) || null; w.pilih = !w.ada; kata.push(w);
    }
    IMPOR = { judul: String(j.judul || '').trim(), isi: String(j.materi || '').trim(), struktur: String(j.struktur || '').trim(), kata, mid: midTujuan || '' };
    viewImporCek();
  };
}
function viewImporCek() {
  const I = IMPOR, baru = I.kata.filter(w => !w.ada).length;
  say(`<button class="o sm" id="back">‹ Kembali</button>
    <h2 style="margin-top:10px">Periksa sebelum disimpan</h2>
    <div class="c">
      <label>Simpan ke</label><select id="pTuju"><option value="">Materi baru</option>${materiTampil().map(m => `<option value="${m.id}" ${m.id === I.mid ? 'selected' : ''}>Tambahkan ke: ${esc(m.judul)}</option>`).join('')}</select>
      <div id="pJudulBox"><label>Judul materi</label><input id="pJudul" dir="auto" value="${esc(I.judul)}">
        <div class="mu" style="margin-top:4px">Untuk kelas: <b>${esc(AKTIF ? namaKelas(AKTIF) : KELAS.map(k => k.nama).join(', '))}</b> (bisa diubah lewat ✏️ Ubah setelah disimpan)</div></div>
      <label>Isi materi <span class="mu">(bisa diubah)</span></label>
      <textarea id="pIsi" dir="auto" style="min-height:160px">${esc(I.isi)}</textarea>
      <details style="margin-top:6px"><summary>👁️ Lihat tampilan materi</summary><div class="prev isi" id="pPrev">${renderIsi(I.isi)}</div></details>
      <label>🧩 Struktur <span class="mu">(bisa diubah, boleh kosong)</span></label>
      <textarea id="pStr" dir="auto" style="min-height:120px">${esc(I.struktur || '')}</textarea>
    </div>
    <div class="c"><h2>Kosakata (${I.kata.length})</h2>
      <div class="mu">${baru} kata baru${I.kata.length - baru ? `, ${I.kata.length - baru} sudah ada di kamus (tidak dimasukkan lagi, hanya ditautkan ke materi ini)` : ''}. Ketuk kata untuk memeriksa atau mengubah. Hilangkan centang untuk tidak memasukkannya.</div>
      <div id="pKata">${I.kata.map((w, i) => `<div class="ck"><input type="checkbox" data-i="${i}" ${w.pilih ? 'checked' : ''} ${w.ada ? 'disabled' : ''} aria-label="pilih"><div class="g" data-i="${i}"><span class="ar">${esc(tampilKata(w))}</span> <span class="tag ${w.jenis}">${JENIS[w.jenis]}</span>${w.ada ? ' <span class="tag">sudah ada</span>' : ''}<div class="mu">${esc(w.arti)}${w.lain ? ` · ${lainLabel(w)}: <span class="ar" style="font-size:18px">${esc(w.lain)}</span>` : ''}</div></div></div>`).join('') || '<div class="empty">Tidak ada kosakata.</div>'}</div>
    </div>
    <button class="w100" id="pSimpan">💾 Simpan materi & kosakata</button>
    <div class="mu" style="margin-top:6px">Hasil dari Claude bisa keliru. Periksa harakat dan artinya sebelum menyimpan.</div>`);
  const tuju = () => { $('#pJudulBox').style.display = $('#pTuju').value ? 'none' : ''; };
  $('#pTuju').onchange = tuju; tuju();
  $('#pIsi').oninput = e => { I.isi = e.target.value; $('#pPrev').innerHTML = renderIsi(I.isi); };
  $('#pJudul').oninput = e => I.judul = e.target.value;
  $('#pStr').oninput = e => I.struktur = e.target.value;
  $$('#pKata input[type=checkbox]').forEach(c => c.onchange = () => I.kata[c.dataset.i].pilih = c.checked);
  $$('#pKata .g').forEach(g => g.onclick = () => {
    const i = +g.dataset.i, w = I.kata[i];
    if (w.ada) return toast('Kata ini sudah ada di kamus. Ubah lewat menu Kamus.');
    formKata(w, nw => { nw.ada = cariSama(nw, KATA) || null; nw.pilih = !nw.ada; I.kata[i] = nw; tutupSheet(); viewImporCek(); }, () => { I.kata.splice(i, 1); tutupSheet(); viewImporCek(); });
  });
  $('#back').onclick = () => viewImpor(I.mid);
  $('#pSimpan').onclick = async () => {
    const tujuan = $('#pTuju').value, btn = $('#pSimpan');
    if (!tujuan && !$('#pJudul').value.trim()) return toast('Isi judul materi');
    btn.disabled = true; btn.textContent = 'Menyimpan…';
    try {
      const db = fb.db, now = Date.now();
      let mid = tujuan;
      if (tujuan) {
        const m = MATERI.find(x => x.id === tujuan);
        await db.collection('materi').doc(tujuan).update({ isi: [m && m.isi, I.isi].filter(Boolean).join('\n\n'), struktur: [m && m.struktur, (I.struktur || '').trim()].filter(Boolean).join('\n\n'), tu: now });
      } else {
        const r = await db.collection('materi').add({ judul: $('#pJudul').value.trim(), isi: I.isi, struktur: (I.struktur || '').trim(), urut: MATERI.length + 1, kelas: AKTIF ? [AKTIF] : KELAS.map(k => k.id), t: now, tu: now });
        mid = r.id;
      }
      const ops = [];
      for (const w of I.kata) {
        if (w.ada) ops.push([db.collection('kata').doc(w.ada.id), { m: firebase.firestore.FieldValue.arrayUnion(mid) }, true]);
        else if (w.pilih) { const { ada, pilih, ...d } = w; ops.push([db.collection('kata').doc(w.id), Object.assign(d, { m: [mid], t: now }), false]); }
      }
      for (let i = 0; i < ops.length; i += 400) {
        const b = db.batch();
        ops.slice(i, i + 400).forEach(([ref, d, upd]) => upd ? b.update(ref, d) : b.set(ref, d));
        await b.commit();
      }
      IMPOR = null; toast('Materi & kosakata tersimpan'); viewMateriDetail(mid);
    } catch (e) { btn.disabled = false; btn.textContent = '💾 Simpan materi & kosakata'; toast(errTeks(e)); }
  };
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
let kamusQ = '', kamusM = '', kamusF = '', kamusJ = '', KAMUS_DARI = null;
function bukaKataDariMateri(id) {
  const w = KATA.find(x => x.id === id); if (!w) return;
  const dari = POS && POS.v === 'materi' ? { id: POS.id, y: Math.round(window.scrollY) } : null;
  detailKata(id, dari);
  ucap(tampilKata(w));
}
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
  const semua = kataTampil().sort(cmpKata);
  const q = kamusQ.trim(), nq = norm(q), lq = q.toLowerCase();
  // Murid: saring menurut status hafalan
  const sid0 = ROLE === 'murid' ? ME.sid : null, p0 = sid0 ? prog(sid0) : null;
  const statusK = w => { const x = p0 ? p0[w.id] : null; return dikuasai(x) ? 'hafal' : x ? 'sedang' : 'belum'; };
  if (!p0) kamusF = '';
  const cocokM = w => !kamusM || (kamusM === '_luar' ? !(w.m || []).length : (w.m || []).includes(kamusM));
  const hitJ = { isim: 0, fiil: 0, harf: 0 }; semua.filter(cocokM).forEach(w => { if (w.jenis in hitJ) hitJ[w.jenis]++; });
  const list0 = semua.filter(w => cocokM(w) && (!kamusJ || w.jenis === kamusJ) && (!q || (nq && norm(w.kata + (w.lain || '') + (w.mashdar || '') + (w.amr || '')).includes(nq)) || String(w.arti).toLowerCase().includes(lq)));
  const hitF = { hafal: 0, sedang: 0, belum: 0 }; if (p0) list0.forEach(w => hitF[statusK(w)]++);
  const list = kamusF ? list0.filter(w => statusK(w) === kamusF) : list0;
  const grup = {}; list.forEach(w => (grup[hurufAwal(w)] = grup[hurufAwal(w)] || []).push(w));
  const huruf = Object.keys(grup);
  const sid = ROLE === 'murid' ? ME.sid : null, p = sid ? prog(sid) : null;
  const hafal = p ? semua.filter(w => dikuasai(p[w.id])).length : 0;
  say(`${KAMUS_DARI ? '<button class="o sm" id="kKembali" style="margin-bottom:8px">‹ Kembali ke materi</button>' : ''}<div class="r" style="margin-bottom:8px"><input id="kQ" type="search" placeholder="Cari kata atau arti…" value="${esc(kamusQ)}" aria-label="Cari"></div>
    <select id="kM" style="margin-bottom:8px"><option value="">Semua materi</option>${materiTampil().map(m => `<option value="${m.id}" ${m.id === kamusM ? 'selected' : ''}>${esc(m.judul)}</option>`).join('')}<option value="_luar" ${kamusM === '_luar' ? 'selected' : ''}>➕ Di luar pelajaran</option></select>
    <div class="chips" id="kJ" style="margin-bottom:8px">${[['', 'Semua jenis'], ['isim', `Isim (${hitJ.isim})`], ['fiil', `Fi'il (${hitJ.fiil})`], ['harf', `Harf (${hitJ.harf})`]].map(([v, n]) => `<button data-j="${v}" class="${v === kamusJ ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="mu">${semua.length} kosakata, urut huruf hijaiyyah${p ? ` · ${hafal} sudah hafal <span class="dot ok" style="display:inline-block"></span>` : ''} · ketuk kata untuk mendengar 🔊</div>
    ${p0 ? `<div class="c" style="margin:8px 0 0;padding:10px">
        <div class="r" style="align-items:center;margin-bottom:6px"><b class="g">📊 Hafalan saya${kamusM ? ' · ' + esc(kamusM === '_luar' ? 'Di luar pelajaran' : (MATERI.find(m => m.id === kamusM) || {}).judul || '') : ''}${kamusJ ? ' · ' + JENIS[kamusJ] : ''}</b><b class="f0" style="color:var(--ok)">${list0.length ? Math.round(hitF.hafal / list0.length * 100) : 0}%</b></div>
        <div class="hbar"><i style="width:${list0.length ? hitF.hafal / list0.length * 100 : 0}%;background:var(--ok)"></i><i style="width:${list0.length ? hitF.sedang / list0.length * 100 : 0}%;background:var(--rd)"></i></div>
        <div class="stats" style="grid-template-columns:repeat(3,1fr);margin-top:8px"><div><b style="color:var(--ok)">${hitF.hafal}</b><span>🟢 Sudah hafal</span></div><div><b style="color:var(--rd)">${hitF.sedang}</b><span>🔴 Sedang dihafal</span></div><div><b>${hitF.belum}</b><span>⚪ Belum dilatih</span></div></div>
        <div class="mu" style="text-align:center">dari ${list0.length} kosakata</div></div>
      <label style="margin-top:8px">Tampilkan</label><div class="chips" id="kF">${[['', `Semua (${list0.length})`], ['hafal', `<span class="dot ok" style="display:inline-block"></span> Sudah hafal (${hitF.hafal})`], ['sedang', `<span class="dot no" style="display:inline-block"></span> Sedang dihafal (${hitF.sedang})`], ['belum', `<span class="dot" style="display:inline-block"></span> Belum dilatih (${hitF.belum})`]].map(([v, n]) => `<button data-f="${v}" class="${v === kamusF ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="mu" style="margin-top:4px">Sudah hafal = benar minimal 2 kali di latihan dan jawaban terakhir benar.</div>
      ${hitF.sedang + hitF.belum ? '<button class="w100" id="kLatBelum" style="margin-top:8px">✏️ Latihan kata yang belum hafal</button>' : ''}` : ''}
    <div class="r" style="margin:8px 0">${ROLE === 'guru' ? '<button class="sm" id="kTambah">+ Tambah kata</button><button class="o sm" id="kTambahBanyak">📝 Banyak kata</button>' : ''}<button class="o sm" id="kWord" ${list.length ? '' : 'disabled'}>⬇️ Unduh Word</button></div>
    ${huruf.length > 1 ? `<div class="huruf">${huruf.map(h => `<button data-h="${h}">${h}</button>`).join('')}</div>` : ''}
    <div id="kList">${huruf.map(h => `<div class="hh ar" id="h-${h}">${h}</div><div class="c" style="padding:4px 10px">${daftarKataHtml(grup[h], sid)}</div>`).join('') || `<div class="empty">${kamusF === 'hafal' && !q ? 'Belum ada kata yang sudah hafal. Ayo latihan! 💪' : kamusF && !q ? 'Tidak ada kata di kelompok ini. 🎉' : q || kamusM ? 'Tidak ada yang cocok.' : 'Belum ada kosakata.'}</div>`}</div>`);
  $('#kQ').oninput = e => { kamusQ = e.target.value; const pos = e.target.selectionStart; viewKamus(); const i = $('#kQ'); i.focus(); try { i.setSelectionRange(pos, pos); } catch (er) { } };
  $('#kM').onchange = e => { kamusM = e.target.value; viewKamus(); };
  $$('#kF button').forEach(b => b.onclick = () => { kamusF = b.dataset.f; viewKamus(); });
  $$('#kJ button').forEach(b => b.onclick = () => { kamusJ = b.dataset.j; viewKamus(); });
  if ($('#kLatBelum')) $('#kLatBelum').onclick = () => { keTab('latihan'); viewLatihanAwal({ sumber: 'belum' }); };
  if ($('#kKembali')) $('#kKembali').onclick = () => {
    const d = KAMUS_DARI; kamusQ = '';
    keTab('materi'); viewMateriDetail(d.id); setTimeout(() => window.scrollTo(0, d.y), 30);
  };
  $$('.huruf button').forEach(b => b.onclick = () => { const el = document.getElementById('h-' + b.dataset.h); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: 'smooth' }); });
  pasangKlikKata('#kList');
  if (ROLE === 'guru') {
    $('#kTambahBanyak').onclick = () => formBanyakKata();
    $('#kTambah').onclick = () => formKata(null, async w => {
      const ada = cariSama(w, KATA);
      if (ada) return toast(`Sudah ada: ${tampilKata(ada)}`);
      try { await fb.db.collection('kata').doc(w.id).set(Object.assign(w, { m: kamusM && kamusM !== '_luar' ? [kamusM] : [], t: Date.now() })); tutupSheet(); toast('Kata ditambahkan'); } catch (e) { toast(errTeks(e)); }
    });
  }
  $('#kWord').onclick = () => unduhWord(list);
}
function detailKata(id, dari) {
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
    ${dari ? '<button class="w100" id="dKamus" style="margin-top:12px">🔤 Buka di Kamus</button>' : ''}
    ${ROLE === 'guru' ? '<button class="w100" id="dUbah" style="margin-top:12px">✏️ Ubah</button>' : ''}
    <button class="o w100" id="dTutup" style="margin-top:8px">Tutup</button>`);
  $('#dTutup').onclick = tutupSheet;
  if ($('#dKamus')) $('#dKamus').onclick = () => {
    kamusQ = strip(w.kata); kamusM = '';
    keTab('kamus'); KAMUS_DARI = dari; viewKamus();
  };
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
    <div class="r"><div><label>Kosakata (mufrad / madhi)</label><div class="mikw"><input class="ar" name="kata" dir="rtl" value="${esc(w.kata)}" required>${MIK_ADA ? '<button type="button" class="mik" data-mik="kata" data-lang="ar-SA" aria-label="Ucapkan kata Arab">🎤</button>' : ''}</div></div>
      <div class="f0" style="width:42%"><label>Jenis</label><select name="jenis">${Object.entries(JENIS).map(([k, v]) => `<option value="${k}" ${w.jenis === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
    <label>Arti bahasa Indonesia</label><div class="mikw"><input name="arti" value="${esc(w.arti)}">${MIK_ADA ? '<button type="button" class="mik" data-mik="arti" data-lang="id-ID" aria-label="Ucapkan arti">🎤</button>' : ''}</div>
    ${MIK_ADA ? '<div class="mu" style="margin-top:4px">🎤 Ketuk mikrofon lalu ucapkan. Hasil suara bahasa Arab tanpa harakat, lengkapi bila perlu.</div>' : ''}
    <label>Jamak (isim) / Mudhari' (fi'il)</label><input class="ar" name="lain" dir="rtl" value="${esc(w.lain)}">
    <div class="r"><div><label>Mashdar</label><input class="ar" name="mashdar" dir="rtl" value="${esc(w.mashdar)}"></div><div><label>Fi'il amr</label><input class="ar" name="amr" dir="rtl" value="${esc(w.amr)}"></div></div>
    <label>Huruf jarr pendamping</label><input class="ar" name="jarr" dir="rtl" value="${esc(w.jarr)}">
    <button class="w100" type="submit" style="margin-top:12px">Simpan</button>
    ${hapus ? '<button class="d w100" type="button" id="fHapus" style="margin-top:8px">Hapus</button>' : ''}
    <button class="o w100" type="button" id="fBatal" style="margin-top:8px">Batal</button></form>`);
  $('#fBatal').onclick = tutupSheet;
  if (hapus) $('#fHapus').onclick = hapus;
  pasangMik('#fK');
  $('#fK').onsubmit = e => {
    e.preventDefault(); const f = e.target.elements, r = {};
    for (const k of ['kata', 'jenis', 'lain', 'mashdar', 'amr', 'jarr', 'arti']) r[k] = f[k].value;
    const nw = rapikanKata(r); if (!nw.kata) return toast('Isi kosakata');
    simpan(nw);
  };
}
// ---------- Masukan suara (Web Speech API) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const MIK_ADA = !!SR;
let mikAktif = null;
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MODE_LAYAR = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const PESAN_MIK = {
  'not-allowed': IOS ? 'Izin mikrofon ditolak. Buka Pengaturan → Safari → Mikrofon → Izinkan, dan Pengaturan → Umum → Papan Ketik → aktifkan Dikte.' : 'Izinkan mikrofon untuk aplikasi ini (ikon gembok di samping alamat).',
  'service-not-allowed': IOS ? (MODE_LAYAR() ? 'Pengenalan suara belum bisa dipakai dari ikon di layar utama iPhone. Buka aplikasi lewat Safari, atau aktifkan Dikte di Pengaturan → Umum → Papan Ketik.' : 'Aktifkan Dikte: Pengaturan → Umum → Papan Ketik → Aktifkan Dikte, lalu coba lagi.') : 'Layanan pengenalan suara tidak tersedia di browser ini. Coba Google Chrome.',
  'no-speech': 'Suara tidak terdengar. Dekatkan HP dan ucapkan lebih keras.',
  'audio-capture': 'Mikrofon tidak ditemukan atau sedang dipakai aplikasi lain.',
  'network': 'Pengenalan suara butuh internet. Periksa koneksi lalu coba lagi.',
  'language-not-supported': 'Bahasa Arab belum didukung pengenalan suara di HP ini.',
  'kosong': 'Suara belum tertangkap. Coba lagi, atau nilai ucapan sendiri.',
};
// onGagal(kode, pesan): dipanggil bila tidak ada hasil sama sekali
function dengar(lang, onHasil, onAkhir, onGagal) {
  if (!SR) { (onGagal || (() => toast('HP ini belum mendukung masukan suara. Pakai mikrofon di keyboard.')))('tidak-ada', 'HP ini belum mendukung pengenalan suara.'); return null; }
  try { if (mikAktif) mikAktif.abort(); } catch (e) { }
  const r = new SR(); r.lang = lang; r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
  let beres = false, sementara = '', galat = '', tm = null;
  const kirim = alt => { if (beres) return; beres = true; clearTimeout(tm); onHasil(alt); };
  r.onresult = e => {
    for (let i = e.resultIndex || 0; i < e.results.length; i++) {
      const res = e.results[i], alt = [...res].map(a => a.transcript).filter(Boolean);
      if (res.isFinal) return kirim(alt);
      if (alt[0]) sementara = alt[0];
    }
    // Di iPhone hasil akhir kadang tidak datang: hentikan setelah hening sejenak
    clearTimeout(tm); tm = setTimeout(() => { try { r.stop(); } catch (er) { } }, 1500);
  };
  r.onerror = e => { galat = e.error || 'galat'; };
  r.onend = () => {
    clearTimeout(tm); mikAktif = null;
    if (!beres && sementara) kirim([sementara]);
    if (!beres) { beres = true; const k = galat === 'aborted' ? '' : galat || 'kosong'; if (k) { const ps = PESAN_MIK[k] || 'Mikrofon: ' + k; onGagal ? onGagal(k, ps) : toast(ps); } }
    if (onAkhir) onAkhir();
  };
  mikAktif = r;
  // Batas 12 detik agar mikrofon tidak menyala terus
  tm = setTimeout(() => { try { r.stop(); } catch (e) { } }, 12000);
  try { r.start(); } catch (e) { clearTimeout(tm); mikAktif = null; (onGagal || toast)(onGagal ? 'mulai' : 'Mikrofon tidak bisa dipakai', 'Mikrofon tidak bisa dipakai. Tutup aplikasi lain yang memakai mikrofon, lalu coba lagi.'); return null; }
  return r;
}
function pasangMik(sel) {
  $$(sel + ' [data-mik]').forEach(b => b.onclick = () => {
    const inp = b.parentNode.querySelector('input,textarea');
    if (b.classList.contains('on')) { try { mikAktif && mikAktif.stop(); } catch (e) { } return; }
    b.classList.add('on');
    dengar(b.dataset.lang, alt => {
      const t = alt[0] || '';
      if (inp.tagName === 'TEXTAREA') inp.value = (inp.value ? inp.value.replace(/\s*$/, '\n') : '') + t; else inp.value = t;
      inp.dispatchEvent(new Event('input'));
    }, () => b.classList.remove('on'));
  });
}
// Tambah banyak kata sekaligus: satu baris satu kata, "كِتَابٌ = buku"
function formBanyakKata() {
  bukaSheet(`<h2>📝 Tambah banyak kata</h2>
    <div class="mu">Satu baris satu kata, tulis <b>kata Arab = arti</b>. Contoh:<div class="ar" style="font-size:20px;text-align:right">كِتَابٌ = buku<br>قَلَمٌ = pena</div>
    Kata yang tidak tertaut ke materi masuk ke kelompok <b>➕ Di luar pelajaran</b>.</div>
    <div class="mikw" style="margin-top:8px"><textarea id="bkT" dir="auto" style="min-height:160px;font-size:20px" placeholder="كِتَابٌ = buku"></textarea></div>
    ${MIK_ADA ? `<div class="r" style="margin-top:6px"><button class="o sm mikb" data-l="ar-SA">🎤 Ucapkan kata Arab</button><button class="o sm mikb" data-l="id-ID">🎤 Ucapkan arti</button></div>
    <div class="mu" style="margin-top:4px">Ucapkan kata Arab, lalu ucapkan artinya. Tanda "=" dipasang otomatis.</div>` : ''}
    <label>Masukkan ke materi</label><select id="bkM"><option value="">➕ Di luar pelajaran</option>${materiTampil().map(m => `<option value="${m.id}" ${m.id === kamusM ? 'selected' : ''}>${esc(m.judul)}</option>`).join('')}</select>
    <label>Jenis kata</label><select id="bkJ">${Object.entries(JENIS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <div id="bkP" class="mu" style="margin-top:6px"></div>
    <button class="w100" id="bkSimpan" style="margin-top:10px">Simpan</button>
    <button class="o w100" id="bkBatal" style="margin-top:8px">Batal</button>`);
  const T = $('#bkT');
  const baca = () => T.value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.split(/\s*[=:–-]\s*/); return { kata: (m[0] || '').trim(), arti: m.slice(1).join(' - ').trim() }; }).filter(x => x.kata);
  const pratinjau = () => { const xs = baca(); $('#bkP').textContent = xs.length ? `${xs.length} kata siap disimpan` + (xs.some(x => !x.arti) ? ` · ${xs.filter(x => !x.arti).length} belum ada artinya` : '') : ''; };
  T.oninput = pratinjau;
  $$('.mikb').forEach(b => b.onclick = () => {
    if (b.classList.contains('on')) { try { mikAktif && mikAktif.stop(); } catch (e) { } return; }
    b.classList.add('on');
    dengar(b.dataset.l, alt => {
      const t = (alt[0] || '').trim(); if (!t) return;
      const ls = T.value.replace(/\s+$/, '').split('\n'); let akhir = ls[ls.length - 1] || '';
      if (b.dataset.l === 'id-ID') { if (akhir && !akhir.includes('=')) ls[ls.length - 1] = akhir + ' = ' + t; else ls.push('= ' + t); }
      else { if (akhir) ls.push(t); else ls[ls.length - 1] = t; }
      T.value = ls.join('\n').replace(/^\n/, ''); pratinjau();
    }, () => b.classList.remove('on'));
  });
  $('#bkBatal').onclick = tutupSheet;
  $('#bkSimpan').onclick = async () => {
    const xs = baca(); if (!xs.length) return toast('Belum ada kata');
    const mid = $('#bkM').value, jenis = $('#bkJ').value, now = Date.now();
    const baru = [], lewat = [];
    for (const x of xs) {
      const w = rapikanKata({ kata: x.kata, arti: x.arti, jenis, lain: '', mashdar: '', amr: '', jarr: '' });
      if (!w.kata) continue;
      const ada = cariSama(w, KATA) || cariSama(w, baru);
      if (ada) { lewat.push(tampilKata(ada)); if (mid && KATA.includes(ada) && !(ada.m || []).includes(mid)) baru.push(Object.assign({}, ada, { m: [...(ada.m || []), mid], _ubah: true })); continue; }
      baru.push(Object.assign(w, { m: mid ? [mid] : [], t: now }));
    }
    try {
      const b = fb.db.batch();
      baru.forEach(w => { const d = Object.assign({}, w); delete d._ubah; delete d.id; b.set(fb.db.collection('kata').doc(w.id), d, { merge: true }); });
      await b.commit(); tutupSheet();
      toast(`${baru.filter(w => !w._ubah).length} kata ditambahkan` + (lewat.length ? ` · ${lewat.length} sudah ada` : ''));
    } catch (e) { toast(errTeks(e)); }
  };
}
// Unduh kamus sebagai tabel Word bernomor (seperti aplikasi Daftar Mufradat)
async function unduhWord(list) {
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
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${pLat('Daftar Kosa Kata Bahasa Arab', { b: 1, c: 1, s: 32 })}${pLat(`${kidAktif() ? namaKelas(kidAktif()) + ' · ' : ''}${list.length} kosa kata, diurutkan menurut huruf hijaiyyah`, { c: 1, s: 20 })}<w:tbl><w:tblPr><w:tblW w:w="15800" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${b}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${W.map(x => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${head}${rows}</w:tbl><w:p/><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:right="520" w:bottom="720" w:left="520" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml', doc);
  unduh(await z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'Daftar Kosa Kata Arab.docx');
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
  kalimat: { n: 'Lengkapi kalimat', d: 'Pilih kata yang tepat untuk mengisi kalimat dari materi', khusus: true },
  bicara: { n: '🗣️ Bicara', d: 'Latihan percakapan dengan suara: dengarkan, lalu ucapkan bagianmu', khusus: true },
};
// ---------- Kalimat dari materi ----------
const bersihNama = l => { const m = String(l).match(RE_PEMBICARA); return m && m[1].trim().split(/\s+/).length <= 3 ? { nama: m[1].trim(), teks: m[2].trim() } : { nama: '', teks: String(l).trim() }; };
// Baris Arab beserta terjemahan (baris "> ..." pertama sesudahnya)
function kalimatMateri(m) {
  const out = []; let cur = null;
  for (const raw of String(m.isi || '').split('\n')) {
    const l = raw.trim(); if (!l) continue;
    if (/^#/.test(l)) { cur = null; continue; }
    const t = l.match(/^>\s?(.*)/);
    if (t) { if (cur && !cur.tr && !banyakArab(t[1])) cur.tr = bersihNama(t[1]).teks; else if (cur && cur.tr && !cur.lat && !banyakArab(t[1])) cur.lat = bersihNama(t[1]).teks; continue; }
    const isi = l.replace(/^[-•*]\s+/, '');
    if (jenisBaris(isi) === 'a') { const b = bersihNama(isi); cur = { ar: b.teks, nama: b.nama, tr: '', lat: '', mid: m.id }; out.push(cur); } else cur = null;
  }
  return out;
}
const RE_KATA_AR = /[\u0621-\u064A\u0671-\u06D3][\u0621-\u065F\u0670-\u06D3\u0640]*/g;
function materiSumber(sumber) {
  if (sumber.startsWith('m:')) return MATERI.filter(m => m.id === sumber.slice(2));
  return materiTampil();
}
// Soal "lengkapi kalimat": satu kata kamus dalam kalimat dikosongkan
function soalKalimat(sumber) {
  const kal = materiSumber(sumber).flatMap(kalimatMateri);
  const calon = [];
  for (const k of kal) {
    const tok = k.ar.match(RE_KATA_AR) || [];
    if (tok.length < 2) continue;
    tok.forEach(t => { const id = cariKataTeks(t); if (id) calon.push({ k, t, id }); });
  }
  return calon;
}
function buatSoalKalimat(c, semua, level) {
  const w = KATA.find(x => x.id === c.id); if (!w) return null;
  const sudah = new Set([norm(c.t)]), out = [];
  // pengecoh: bentuk kata lain dari kalimat materi, diutamakan jenis yang sama / mirip (level)
  let pool = semua.filter(x => x.id !== c.id);
  if (level > 1) pool = pool.map(x => [miripKata(w, KATA.find(y => y.id === x.id) || w) + Math.random() * .05, x]).sort((a, b) => b[0] - a[0]).map(a => a[1]);
  else pool = acak(pool);
  for (const x of pool) { const n = norm(x.t); if (sudah.has(n)) continue; sudah.add(n); out.push(x.t); if (out.length === 3) break; }
  if (out.length < 3) for (const x of acak(KATA)) { if (x.id === c.id) continue; const v = tampilKata(x), n = norm(v); if (sudah.has(n)) continue; sudah.add(n); out.push(v); if (out.length === 3) break; }
  if (out.length < 3) return null;
  let kena = false;
  const kosong = c.k.ar.replace(RE_KATA_AR, t => (!kena && t === c.t) ? (kena = true, '＿＿＿') : t);
  return { w, tipe: 'kalimat', tanya: c.k.tr ? 'Lengkapi kalimat · ' + c.k.tr : 'Lengkapi kalimat ini', q: kosong, qAr: true, opsi: acak([c.t, ...out]), jawab: c.t, oAr: true, utuh: c.k.ar, mid: c.k.mid };
}
let LAT = { sumber: 'semua', tipe: 'campur', n: 10, level: +(localStorage.getItem('arab-level') || 1) };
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
let BUNYI = localStorage.getItem('arab-bunyi') !== '0', AC = null;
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
  live = null; Q = null; ingat();
  if (o) Object.assign(LAT, o);
  const pool = kumpulanKata(LAT.sumber);
  const nKal = soalKalimat(LAT.sumber).length, nDialog = materiSumber(LAT.sumber).filter(m => kalimatMateri(m).filter(k => k.nama).length >= 2).length;
  const tipeOk = Object.keys(TIPE).filter(t => t === 'kalimat' ? nKal >= 1 && KATA.length >= 4 : t === 'bicara' ? nDialog >= 1 : !TIPE[t].ok || pool.filter(TIPE[t].ok).length >= 4 && KATA.filter(TIPE[t].ok).length >= 4);
  if (!tipeOk.includes(LAT.tipe)) LAT.tipe = 'campur';
  const sumberOpts = [['semua', 'Semua kosakata'], ...(ROLE === 'murid' ? [['belum', 'Kata yang belum hafal']] : []), ...materiTampil().map(m => ['m:' + m.id, m.judul])];
  if (LAT.sumber.startsWith('ids:')) sumberOpts.unshift([LAT.sumber, 'Ulang kata yang salah']);
  say(`<h2>✏️ Latihan</h2>
    ${ROLE === 'murid' && KUIS_AKTIF[0] ? `<div class="c" style="border-color:var(--p);text-align:center"><b>🎮 Kuis bareng sedang dibuka guru</b><div class="mu">${esc(KUIS_AKTIF[0].judul)}</div><button class="w100" id="lKuis" style="margin-top:8px">Ikut kuis</button></div>` : ''}
    ${ROLE === 'guru' ? '<div class="mu" style="margin-bottom:8px">Mode coba: hasil latihan guru tidak disimpan.</div>' : ''}
    <div class="c">
      <label>Kosakata dari</label><select id="lSum">${sumberOpts.map(([v, n]) => `<option value="${esc(v)}" ${v === LAT.sumber ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <div class="mu" style="margin-top:4px">${pool.length} kata</div>
      <label>Jenis latihan</label>
      <div class="chips" id="lTipe">${tipeOk.map(t => `<button data-t="${t}" class="${t === LAT.tipe ? 'on' : ''}">${TIPE[t].n}</button>`).join('')}</div>
      <div class="mu" style="margin-top:4px" id="lDesk">${esc(TIPE[LAT.tipe].d)}</div>
      ${LAT.tipe === 'bicara' ? '' : `<label>Jumlah soal</label>`}
      <div class="chips" id="lN" ${LAT.tipe === 'bicara' ? 'hidden' : ''}>${[5, 10, 20, 30].map(n => `<button data-n="${n}" class="${n === LAT.n ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${LAT.tipe === 'kalimat' ? `<div class="mu" style="margin-top:4px">${nKal} kalimat bisa dilatih dari materi.</div>` : ''}
      ${LAT.tipe === 'bicara' ? `<div class="mu" style="margin-top:4px">${nDialog} percakapan tersedia. ${MIK_ADA ? 'Aplikasi akan meminta izin memakai mikrofon.' : 'HP ini belum bisa mengenali suara: Anda menilai ucapan sendiri.'}</div>` : ''}
      ${LAT.tipe !== 'kartu' && LAT.tipe !== 'bicara' ? `<label>Level</label>
      <div class="chips" id="lLv">${[1, 2, 3].map(v => `<button data-v="${v}" class="${v === LAT.level ? 'on' : ''}">${v}. ${LEVEL_KUIS[v][0]}</button>`).join('')}</div>
      <div class="mu" style="margin-top:4px">${esc(LEVEL_KUIS[LAT.level][1])}</div>` : ''}
      <label>Bunyi saat menjawab</label>
      <div class="chips" id="lBunyi"><button data-b="1" class="${BUNYI ? 'on' : ''}">🔔 Nyala</button><button data-b="0" class="${BUNYI ? '' : 'on'}">🔕 Mati</button></div>
      <button class="w100" id="lMulai" style="margin-top:14px" ${LAT.tipe === 'bicara' || LAT.tipe === 'kalimat' ? '' : pool.length < (LAT.tipe === 'kartu' ? 1 : 4) || KATA.length < 4 ? 'disabled' : ''}>Mulai latihan</button>
      ${LAT.tipe === 'bicara' || LAT.tipe === 'kalimat' ? '' : KATA.length < 4 ? '<div class="mu" style="margin-top:6px">Latihan bisa dimulai setelah ada minimal 4 kosakata di kamus.</div>' : pool.length < 4 ? '<div class="mu" style="margin-top:6px">Kosakata di pilihan ini kurang dari 4.</div>' : ''}
    </div>
    ${ROLE === 'murid' ? riwayatLatihanHtml(HASIL.filter(h => h.sid === ME.sid), 5) : ''}
    ${ROLE === 'murid' && KUIS_SELESAI.length ? `<div class="c"><h2>🎮 Kuis bareng sebelumnya</h2>${KUIS_SELESAI.slice(0, 15).map(k => `<div class="row" data-kuis="${k.id}"><div class="g"><b>${esc(k.judul)}</b><div class="mu">${fmtWaktu(k.t)} · ${(k.soal || []).length} soal</div></div><span class="f0">›</span></div>`).join('')}</div>` : ''}`);
  $('#lSum').onchange = e => viewLatihanAwal({ sumber: e.target.value });
  $$('#lTipe button').forEach(b => b.onclick = () => viewLatihanAwal({ tipe: b.dataset.t }));
  $$('#lN button').forEach(b => b.onclick = () => viewLatihanAwal({ n: +b.dataset.n }));
  $$('#lLv button').forEach(b => b.onclick = () => { localStorage.setItem('arab-level', b.dataset.v); viewLatihanAwal({ level: +b.dataset.v }); });
  $$('#lBunyi button').forEach(b => b.onclick = () => { BUNYI = b.dataset.b === '1'; localStorage.setItem('arab-bunyi', BUNYI ? '1' : '0'); viewLatihanAwal(); if (BUNYI) bunyi('benar'); });
  $('#lMulai').onclick = mulaiLatihan;
  if ($('#lKuis')) $('#lKuis').onclick = () => viewKuisMurid(KUIS_AKTIF[0].id);
  $$('[data-kuis]').forEach(r => r.onclick = () => viewKuisMurid(r.dataset.kuis));
}
// ---------- Latihan bicara (percakapan dengan suara) ----------
const normUcap = t => norm(String(t).replace(/[^\u0621-\u064A\u0671-\u06D3\s]/g, ' ')).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
function cocokUcap(target, alts) {
  const kt = (target.match(RE_KATA_AR) || []);
  let best = null;
  for (const a of alts) {
    const ka = (a.match(RE_KATA_AR) || []).map(normUcap);
    const pakai = new Set();
    const hasil = kt.map(w => {
      const n = normUcap(w), n2 = n.replace(/^(و|ف)?(ال|ل)?/, '');
      const i = ka.findIndex((x, j) => !pakai.has(j) && (x === n || x.replace(/^(و|ف)?(ال|ل)?/, '') === n2 || (n2.length >= 3 && jarakKata(x.replace(/^(و|ف)?(ال|ل)?/, ''), n2) <= 1)));
      if (i >= 0) pakai.add(i); return i >= 0;
    });
    const skor = kt.length ? hasil.filter(Boolean).length / kt.length : 0;
    if (!best || skor > best.skor) best = { skor, hasil, dengar: a };
  }
  return best || { skor: 0, hasil: kt.map(() => false), dengar: '' };
}
function pilihBicara(sumber) {
  const mats = materiSumber(sumber).filter(m => kalimatMateri(m).filter(k => k.nama).length >= 2);
  if (!mats.length) return toast('Belum ada percakapan di materi.');
  if (mats.length > 1 && !sumber.startsWith('m:')) {
    say(`<button class="o sm" id="bKembali" style="margin-bottom:8px">‹ Kembali</button><h2>🗣️ Latihan bicara</h2><div class="mu" style="margin-bottom:8px">Pilih percakapan yang ingin dilatih.</div>
      <div class="c">${mats.map(m => `<div class="row" data-m="${m.id}"><div class="g"><b>${esc(m.judul)}</b><div class="mu">${kalimatMateri(m).filter(k => k.nama).length} kalimat</div></div><span class="f0">›</span></div>`).join('')}</div>`);
    $('#bKembali').onclick = () => viewLatihanAwal();
    $$('[data-m]').forEach(r => r.onclick = () => pilihPeran(r.dataset.m));
    return;
  }
  pilihPeran(mats[0].id);
}
function pilihPeran(mid) {
  live = null;
  const m = MATERI.find(x => x.id === mid); if (!m) return;
  const kal = kalimatMateri(m).filter(k => k.nama), nama = [...new Set(kal.map(k => k.nama))];
  say(`<button class="o sm" id="bKembali" style="margin-bottom:8px">‹ Kembali</button>
    <div class="c" style="text-align:center"><div class="mu">🗣️ Latihan bicara</div><h2 style="justify-content:center">${esc(m.judul)}</h2>
      <div class="mu">Aplikasi membacakan kalimat lawan bicara. Saat giliran Anda, ketuk 🎤 lalu ucapkan kalimatnya.</div></div>
    <div class="c"><h2>Saya berperan sebagai</h2><div class="chips" id="bPeran">${nama.map((n, i) => `<button data-i="${i}" class="${i === 0 ? 'on' : ''}"><span class="spk s${i % 4}">${esc(n)}</span></button>`).join('')}<button data-i="-1">Semua peran</button></div>
      <label>Tulisan kalimat saya</label><div class="chips" id="bTulis"><button data-v="1" class="on">Tampilkan teks Arab</button><button data-v="0">Hanya terjemahan (lebih sulit)</button></div>
      <button class="w100" id="bMulai" style="margin-top:12px">Mulai</button></div>`);
  let peran = 0, tulis = true;
  $$('#bPeran button').forEach(b => b.onclick = () => { peran = +b.dataset.i; $$('#bPeran button').forEach(x => x.classList.toggle('on', x === b)); });
  $$('#bTulis button').forEach(b => b.onclick = () => { tulis = b.dataset.v === '1'; $$('#bTulis button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#bKembali').onclick = () => viewLatihanAwal();
  $('#bMulai').onclick = () => jalankanBicara(m, peran < 0 ? null : nama[peran], tulis);
}
function jalankanBicara(m, peranku, tulis) {
  live = null; ingat();
  const kal = kalimatMateri(m).filter(k => k.nama), nama = [...new Set(kal.map(k => k.nama))];
  const warna = n => nama.indexOf(n) % 4;
  const giliran = k => !peranku || k.nama === peranku;
  const B = { i: 0, nilai: [], selesai: false };
  const total = kal.filter(giliran).length;
  const gelembung = (k, j) => `<div class="blb ${giliran(k) ? 'ku' : ''} bc${warna(k.nama)}"><b class="spk s${warna(k.nama)}">${esc(k.nama)}</b>
      <div class="ar" style="font-size:24px;line-height:1.9">${j && j.hasil ? (k.ar.match(/\S+/g) || []).map((w, x) => { const ok = j.peta[x]; return `<span style="color:${ok === undefined ? 'inherit' : ok ? 'var(--ok)' : 'var(--rd)'}">${esc(w)}</span>`; }).join(' ') : esc(k.ar)}</div>
      ${k.tr ? `<div class="mu">${esc(k.tr)}</div>` : ''}${j && j.hasil ? `<div class="mu">${j.ok ? '✅' : '🔁'} ${Math.round(j.skor * 100)}%</div>` : ''}</div>`;
  const render = () => {
    const sudah = kal.slice(0, B.i), k = kal[B.i];
    const atas = `<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${B.i / kal.length * 100}%"></i></div><span class="f0 mu">${B.i}/${kal.length}</span><button class="o sm f0" id="bStop">Berhenti</button></div>`;
    if (!k) return akhir();
    const sejarah = sudah.map((x, j) => gelembung(x, B.nilai[j])).join('');
    if (!giliran(k)) {
      say(`${atas}<div id="bChat">${sejarah}${gelembung(k)}</div><div class="mu" style="text-align:center;margin-top:8px">🔊 ${esc(k.nama)} berbicara…</div>
        <div class="r" style="margin-top:8px"><button class="o" id="bUlang">🔁 Ulangi</button><button id="bLanjut">Lanjut →</button></div>`);
      const lanjut = () => { if (B.i < kal.length && kal[B.i] === k) { B.nilai[B.i] = null; B.i++; render(); } };
      $('#bUlang').onclick = () => ucap(k.ar);
      $('#bLanjut').onclick = () => { stopSuara(); lanjut(); };
      ucap(k.ar, false, null, () => setTimeout(() => { if ($('#bLanjut') && kal[B.i] === k) lanjut(); }, 700));
    } else {
      const tampil = tulis ? esc(k.ar) : '<span class="mu" style="font-size:16px">(ucapkan dalam bahasa Arab)</span>';
      say(`${atas}<div id="bChat">${sejarah}<div class="blb ku bc${warna(k.nama)} giliran"><b class="spk s${warna(k.nama)}">Giliran Anda · ${esc(k.nama)}</b>
          <div class="ar" style="font-size:26px;line-height:1.9" id="bTeks">${tampil}</div>${k.tr ? `<div class="mu">${esc(k.tr)}</div>` : ''}</div></div>
        <div id="bHasil"></div>
        <div style="text-align:center;margin-top:10px"><button class="mikbesar" id="bMik" aria-label="Bicara">🎤</button><div class="mu" id="bStatus">${MIK_ADA ? 'Ketuk lalu ucapkan kalimat di atas' : 'Ucapkan kalimatnya, lalu nilai sendiri'}</div></div>
        <div class="r" style="margin-top:10px"><button class="o sm" id="bContoh">🔊 Contoh</button><button class="o sm" id="bPelan">🐢 Pelan</button><button class="o sm" id="bLewat">Lewati</button></div>`);
      $('#bContoh').onclick = () => ucap(k.ar); $('#bPelan').onclick = () => ucap(k.ar, true);
      $('#bLewat').onclick = () => simpan({ skor: 0, ok: false, hasil: false });
      const simpan = j => { B.nilai[B.i] = j; B.i++; render(); };
      const tampilHasil = c => {
        const tok = k.ar.match(/\S+/g) || [], peta = {}; let x = 0;
        tok.forEach((w, ti) => { if ((w.match(RE_KATA_AR) || []).length) { peta[ti] = c.hasil[x]; x += (w.match(RE_KATA_AR) || []).length; } });
        const ok = c.skor >= 0.7;
        bunyi(ok ? 'benar' : 'salah');
        $('#bTeks').innerHTML = tok.map((w, ti) => `<span style="color:${peta[ti] === undefined ? 'inherit' : peta[ti] ? 'var(--ok)' : 'var(--rd)'}">${esc(w)}</span>`).join(' ');
        $('#bHasil').innerHTML = `<div class="c" style="text-align:center;margin-top:8px;background:${ok ? 'var(--okb)' : 'var(--rdb)'}"><b style="font-size:20px">${ok ? '✅ Bagus!' : '🔁 Hampir, coba lagi'}</b> <b>${Math.round(c.skor * 100)}%</b>
          ${c.dengar ? `<div class="mu">Terdengar: <span class="ar" style="font-size:18px">${esc(c.dengar)}</span></div>` : ''}
          <div class="r" style="margin-top:8px"><button class="o" id="bCoba">🎤 Ulangi</button><button id="bOk">${B.i + 1 < kal.length ? 'Lanjut →' : 'Selesai'}</button></div></div>`;
        $('#bCoba').onclick = () => { $('#bHasil').innerHTML = ''; $('#bTeks').innerHTML = tulis ? esc(k.ar) : ''; $('#bMik').click(); };
        $('#bOk').onclick = () => simpan({ skor: c.skor, ok, hasil: true, peta });
      };
      $('#bMik').onclick = () => {
        stopSuara();
        if (!MIK_ADA) {
          $('#bTeks').innerHTML = esc(k.ar);
          $('#bHasil').innerHTML = `<div class="c" style="text-align:center;margin-top:8px"><div class="mu">Bandingkan dengan contoh (🔊). Apakah ucapan Anda sudah benar?</div>
            <div class="r" style="margin-top:8px"><button class="o" id="bBelum">🔁 Belum</button><button id="bSudah" style="background:var(--ok)">✅ Sudah benar</button></div></div>`;
          $('#bBelum').onclick = () => { bunyi('salah'); simpan({ skor: 0, ok: false, hasil: false }); };
          $('#bSudah').onclick = () => { bunyi('benar'); simpan({ skor: 1, ok: true, hasil: false }); };
          return;
        }
        const b = $('#bMik'); b.classList.add('on'); $('#bStatus').textContent = '🎙️ Mendengarkan… ucapkan sekarang';
        $('#bHasil').innerHTML = '';
        const gagal = (kode, pesan) => {
          if (!$('#bHasil')) return;
          bunyi('salah');
          $('#bHasil').innerHTML = `<div class="c" style="text-align:center;margin-top:8px;border-color:var(--wn)"><b>🎤 ${esc(pesan)}</b>
            <div class="mu" style="margin-top:6px">Sambil menunggu, Anda bisa menilai ucapan sendiri: dengarkan 🔊 Contoh, ucapkan, lalu pilih.</div>
            <div class="r" style="margin-top:8px"><button class="o" id="bBelum">🔁 Belum</button><button id="bSudah" style="background:var(--ok)">✅ Sudah benar</button></div></div>`;
          $('#bBelum').onclick = () => { simpan({ skor: 0, ok: false, hasil: false }); };
          $('#bSudah').onclick = () => { bunyi('benar'); simpan({ skor: 1, ok: true, hasil: false }); };
        };
        // Beri jeda agar suara contoh benar-benar berhenti (penting di iPhone)
        setTimeout(() => dengar('ar-SA', alt => { const c = cocokUcap(k.ar, alt); if ($('#bTeks')) tampilHasil(c); }, () => { if ($('#bMik')) { $('#bMik').classList.remove('on'); $('#bStatus').textContent = 'Ketuk lalu ucapkan kalimat di atas'; } }, gagal), IOS ? 350 : 50);
      };
    }
    $('#bStop').onclick = () => { stopSuara(); if (mikAktif) try { mikAktif.abort(); } catch (e) { } B.nilai.some(Boolean) ? akhir() : viewLatihanAwal(); };
    setTimeout(() => { const g = $('.giliran') || [...$$('.blb')].pop(); if (g) g.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30);
  };
  const akhir = async () => {
    const nil = B.nilai.filter(Boolean), benar = nil.filter(j => j.ok).length, tot = Math.max(nil.length, 1);
    const nilai = Math.round(nil.reduce((a, j) => a + j.skor, 0) / tot * 100);
    setTimeout(() => bunyi('selesai'), 300);
    say(`<div class="c" style="text-align:center"><div class="mu">🗣️ ${esc(m.judul)}${peranku ? ' · sebagai ' + esc(peranku) : ''}</div>
      <div style="font-size:56px;font-weight:800;color:var(--p)">${nilai}</div><div>${benar} dari ${nil.length} kalimat diucapkan dengan baik</div>
      <div style="margin-top:6px;font-weight:600">${nilai >= 90 ? 'Mumtaz! Fasih sekali 🌟' : nilai >= 70 ? 'Jayyid jiddan! 👏' : 'Terus berlatih, pasti lancar 💪'}</div>
      <div class="mu" id="qSimpan" style="margin-top:6px">${ROLE === 'murid' ? 'Menyimpan hasil…' : 'Mode coba guru: hasil tidak disimpan.'}</div></div>
      <div class="r"><button class="o" id="bLagi">🔁 Ulangi</button><button id="bTukar">🔄 Ganti peran</button></div>
      <button class="o w100" id="bSelesai" style="margin-top:8px">Latihan lain</button>`);
    $('#bLagi').onclick = () => jalankanBicara(m, peranku, tulis);
    $('#bTukar').onclick = () => pilihPeran(m.id);
    $('#bSelesai').onclick = () => viewLatihanAwal();
    if (ROLE !== 'murid' || !nil.length) { if ($('#qSimpan') && ROLE === 'murid') $('#qSimpan').textContent = ''; return; }
    try {
      const dataH = { sid: ME.sid, uid: ME.uid, t: Date.now(), mode: 'bicara', sumber: m.judul, benar, total: nil.length, nilai, salah: [], mid: m.id };
      try { await fb.db.collection('hasil').doc().set(dataH); } catch (e) { delete dataH.mid; await fb.db.collection('hasil').doc().set(dataH); }
      if ($('#qSimpan')) $('#qSimpan').textContent = 'Hasil tersimpan ✓';
    } catch (e) { if ($('#qSimpan')) $('#qSimpan').textContent = 'Gagal menyimpan: ' + errTeks(e); }
  };
  render();
}
function riwayatLatihanHtml(list, maks, hapus) {
  list = [...list].sort((a, b) => b.t - a.t).slice(0, maks);
  if (!list.length) return '';
  return `<div class="c"><h2>Latihan terakhir</h2>${list.map(h => `<div class="row" style="cursor:default"><div class="g"><b>${esc(h.sumber || '')}</b><div class="mu">${esc(TIPE_EXTRA[h.mode] || (TIPE[h.mode] || {}).n || h.mode)} · ${fmtWaktu(h.t)}</div></div><b style="font-size:18px">${h.nilai}</b><span class="mu">${h.benar}/${h.total}</span>${hapus ? `<button class="o sm f0 hapusH" data-h="${h.id}" aria-label="Hapus latihan ini">🗑</button>` : ''}</div>`).join('')}</div>`;
}
// Bentuk satu soal pilihan ganda; null bila pilihan pengecohnya kurang
// Urutan calon pengecoh: level 1 acak, level 2 dari kata yang agak mirip, level 3 dari kata yang paling mirip
function calonPengecoh(w, level) {
  if ((level || 1) <= 1) return acak(KATA);
  const urut = KATA.filter(x => x.id !== w.id).map(x => [miripKata(w, x) + Math.random() * 0.05, x]).sort((a, b) => b[0] - a[0]).map(a => a[1]);
  return level >= 3 ? urut : [...acak(urut.slice(0, 8)), ...urut.slice(8)];
}
function buatSoal(w, tipe, level) {
  const ambil = (fld, filt, ar) => {
    const sudah = new Set([ar ? norm(fld(w)) : fld(w).toLowerCase()]), out = [];
    for (const x of calonPengecoh(w, level)) {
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
  if (LAT.tipe === 'bicara') return pilihBicara(LAT.sumber);
  if (LAT.tipe === 'kalimat') {
    const semua = soalKalimat(LAT.sumber), soal = [], dipakai = new Set();
    for (const c of acak(semua)) {
      if (soal.length >= LAT.n) break;
      const kunci = c.k.ar; if (dipakai.has(kunci)) continue;
      const q = buatSoalKalimat(c, semua, LAT.level); if (q) { soal.push(q); dipakai.add(kunci); }
    }
    if (!soal.length) return toast('Belum ada kalimat yang bisa dilatih.');
    Q = { soal, i: 0, jawab: [], mode: 'kalimat', sumber: namaSumber(LAT.sumber) + (LAT.level > 1 ? ' · ' + LEVEL_KUIS[LAT.level][0] : ''), mid: LAT.sumber.startsWith('m:') ? LAT.sumber.slice(2) : '' };
    return tampilSoal();
  }
  const pool = kumpulanKata(LAT.sumber), p = ROLE === 'murid' ? prog(ME.sid) : {};
  // Kata yang belum hafal / sering salah didahulukan, diacak sedikit
  const skor = w => { const s = p[w.id]; return (s ? (s[2] ? s[0] * 2 : 0) - s[1] * 2 : -1) + Math.random() * 3; };
  const urut = pool.map(w => [skor(w), w]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const soal = [];
  for (const w of urut) {
    if (soal.length >= LAT.n) break;
    if (LAT.tipe === 'kartu') { soal.push({ w, tipe: 'kartu' }); continue; }
    const tipeList = LAT.tipe === 'campur' ? acak(['arti', 'kata', 'arti', 'kata', 'lain', 'mashdar', 'amr'].filter(t => TIPE[t].ok(w))) : [LAT.tipe];
    for (const t of tipeList) { if (!TIPE[t].ok(w)) continue; const s = buatSoal(w, t, LAT.level); if (s) { soal.push(s); break; } }
  }
  if (!soal.length) return toast('Tidak ada soal yang bisa dibuat dari pilihan ini.');
  Q = { soal: acak(soal), i: 0, jawab: [], mode: LAT.tipe, sumber: namaSumber(LAT.sumber) + (LAT.tipe !== 'kartu' && LAT.level > 1 ? ' · ' + LEVEL_KUIS[LAT.level][0] : ''), mid: LAT.sumber.startsWith('m:') ? LAT.sumber.slice(2) : '' };
  tampilSoal();
}
function infoKataHtml(w) {
  const bag = [w.arti && esc(w.arti), w.lain && `${lainLabel(w)}: <span class="ar" style="font-size:20px">${esc(w.lain)}</span>`, w.mashdar && `Mashdar: <span class="ar" style="font-size:20px">${esc(w.mashdar)}</span>`, w.amr && `Amr: <span class="ar" style="font-size:20px">${esc(w.amr)}</span>`].filter(Boolean);
  return `<div class="c" style="margin-top:10px;text-align:center"><span class="ar" style="font-size:28px">${esc(tampilKata(w))}</span> ${tombolUcap(tampilKata(w))}<div class="mu">${bag.join(' · ')}</div></div>`;
}
function tampilSoal() {
  live = null; ingat('lat', null, Q);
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
    say(`${atas}<div class="soal"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}${s.tipe === 'kalimat' ? ' qk' : ''}">${esc(s.q)}</div>${s.qAr && s.tipe !== 'kalimat' ? tombolUcap(s.q) : ''}</div>
      <div class="opsi" id="qOpsi">${s.opsi.map((o, i) => `<button data-i="${i}" class="${s.oAr ? 'ar' : ''}">${esc(o)}</button>`).join('')}</div><div id="qInfo"></div>`);
    $$('#qOpsi button').forEach(b => b.onclick = () => {
      const pilih = s.opsi[+b.dataset.i], benar = pilih === s.jawab;
      $$('#qOpsi button').forEach(x => { x.disabled = true; x.style.opacity = 1; if (s.opsi[+x.dataset.i] === s.jawab) x.classList.add('benar'); });
      if (!benar) b.classList.add('salah');
      bunyi(benar ? 'benar' : 'salah'); if (navigator.vibrate && !benar) try { navigator.vibrate(120); } catch (e) { }
      $('#qInfo').innerHTML = `${s.utuh ? `<div class="c" style="margin-top:10px;text-align:center"><div class="ar" style="font-size:26px;line-height:1.9">${esc(s.utuh)}</div>${tombolUcap(s.utuh)}</div>` : ''}${infoKataHtml(s.w)}<button class="w100" id="qLanjut" style="margin-top:4px">${Q.i + 1 < n ? 'Lanjut →' : 'Lihat hasil'}</button>`;
      $('#qLanjut').onclick = () => jawabSoal(benar);
      if (s.utuh) setTimeout(() => ucap(s.utuh), 300);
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
  ingat();
  const total = Q.jawab.length, benar = Q.jawab.filter(j => j.ok).length, nilai = Math.round(benar / total * 100);
  const salah = [...new Set(Q.jawab.filter(j => !j.ok).map(j => j.id))];
  setTimeout(() => bunyi('selesai'), 350);
  const pesan = nilai === 100 ? 'Mumtaz! Sempurna 🌟' : nilai >= 80 ? 'Jayyid jiddan! 👏' : nilai >= 60 ? 'Jayyid, terus berlatih 💪' : 'Ayo ulangi lagi, pasti bisa 🤲';
  say(`<div class="c" style="text-align:center"><div class="mu">${esc(Q.sumber)} · ${esc((TIPE[Q.mode] || {}).n || Q.mode)}</div>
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
    const dataH = Object.assign({ sid, uid: ME.uid, t: now, mode: Q.mode, sumber: Q.sumber, benar, total, nilai, salah: salah.slice(0, 100) }, Q.mid ? { mid: Q.mid } : {});
    b.set(db.collection('hasil').doc(), dataH);
    b.set(db.collection('progres').doc(sid), { k, t: now }, { merge: true });
    try { await b.commit(); }
    catch (e) { if (!dataH.mid) throw e; delete dataH.mid; const b2 = db.batch(); b2.set(db.collection('hasil').doc(), dataH); b2.set(db.collection('progres').doc(sid), { k, t: now }, { merge: true }); await b2.commit(); }
    if ($('#qSimpan')) $('#qSimpan').textContent = '✓ Hasil tersimpan dan terlihat oleh guru';
  } catch (e) { if ($('#qSimpan')) $('#qSimpan').textContent = 'Hasil belum tersimpan: ' + errTeks(e); }
}

// =================================================================
//                    KUIS BARENG (LANGSUNG, BERSAMA)
// =================================================================
// kuis/{id}: { kid, judul, soal:[{tanya,q,qAr,opsi,oAr,j,w}], dur, status:'tunggu'|'soal'|'hasil'|'selesai', i, aktif, t, guru }
// kuis/{id}/jawab/{sid}: { sid, nama, a: { '0': { p: pilihan, d: lama menjawab (ms) } }, t }
let KUIS = [], KUIS_AKTIF = [], KUIS_SELESAI = [], kuisUnsub = [], kuisTimer = null, diKuis = '';
const WARNA_OPSI = ['#d64545', '#2f6fd6', '#d9a21b', '#1d8a4f'];
const HURUF_OPSI = ['A', 'B', 'C', 'D'];
function tutupKuis() {
  kuisUnsub.forEach(f => { try { f(); } catch (e) { } }); kuisUnsub = [];
  if (kuisTimer) { clearInterval(kuisTimer); kuisTimer = null; }
  diKuis = ''; banKuis();
}
// Poin: benar = 500 + bonus kecepatan sampai 500
function poinJawab(k, i, x) {
  const s = k.soal[i];
  if (!x || !s || x.p !== s.j) return 0;
  if (k.mode === 'mandiri') return 100;
  const dur = (k.dur || 20) * 1000;
  return 500 + Math.round(500 * Math.max(0, 1 - (x.d || dur) / dur));
}
function skorKuis(k, jawab, sampai) {
  const n = sampai == null ? k.soal.length : sampai;
  return jawab.map(j => {
    let poin = 0, benar = 0;
    for (let i = 0; i < n; i++) { const x = (j.a || {})[i]; const p = poinJawab(k, i, x); poin += p; if (p) benar++; }
    return { sid: j.sid || j.id, nama: j.nama || (muridById(j.sid || j.id) || {}).nama || '?', poin, benar };
  }).sort((a, b) => b.poin - a.poin || b.benar - a.benar || a.nama.localeCompare(b.nama, 'id'));
}
// Diagram batang sebaran jawaban satu soal
function diagramOpsi(k, i, jawab, mySid) {
  const s = k.soal[i], hit = [0, 0, 0, 0];
  let total = 0;
  jawab.forEach(j => { const x = (j.a || {})[i]; if (x && x.p >= 0 && x.p < 4) { hit[x.p]++; total++; } });
  const maks = Math.max(1, ...hit), my = mySid ? ((jawab.find(j => (j.sid || j.id) === mySid) || {}).a || {})[i] : null;
  return `<div class="kdiag">${s.opsi.map((o, p) => `<div class="kd ${p === s.j ? 'ok' : ''}">
      <div class="kdl"><span class="kh" style="background:${WARNA_OPSI[p]}">${HURUF_OPSI[p]}</span><span class="${s.oAr ? 'ar' : ''} kdt">${esc(o)}</span>${p === s.j ? ' ✅' : ''}${my && my.p === p ? ' <span class="mu">(pilihan Anda)</span>' : ''}</div>
      <div class="kdb"><i style="width:${hit[p] / maks * 100}%;background:${WARNA_OPSI[p]}"></i><b>${hit[p]}</b></div></div>`).join('')}</div>
    <div class="mu" style="text-align:center;margin-top:6px">${total ? Math.round(hit[s.j] / total * 100) : 0}% menjawab benar · ${total} jawaban</div>`;
}
function rankingHtml(rank, maks, mySid) {
  if (!rank.length) return '<div class="empty">Belum ada peserta.</div>';
  const med = ['🥇', '🥈', '🥉'];
  return rank.slice(0, maks).map((r, i) => `<div class="row" style="cursor:default${r.sid === mySid ? ';background:var(--sel)' : ''}"><b class="f0" style="width:30px;text-align:center">${med[i] || i + 1}</b><div class="g"><b>${esc(r.nama)}</b></div><span class="mu f0">${r.benar} benar</span><b class="f0" style="min-width:52px;text-align:right">${r.poin}</b></div>`).join('');
}
function hasilAkhirHtml(k, jawab, mySid) {
  const rank = skorKuis(k, jawab), n = k.soal.length, N = rank.length;
  const rata = N ? Math.round(rank.reduce((a, r) => a + r.benar, 0) / N / n * 100) : 0;
  const perSoal = k.soal.map((s, i) => { let b = 0, t = 0; jawab.forEach(j => { const x = (j.a || {})[i]; if (x) { t++; if (x.p === s.j) b++; } }); return N ? Math.round(b / N * 100) : 0; });
  const sulit = perSoal.length ? perSoal.indexOf(Math.min(...perSoal)) : -1;
  // Sebaran nilai peserta (0–100) dalam 5 kelompok
  const kel = [0, 0, 0, 0, 0]; rank.forEach(r => { const v = Math.round(r.benar / n * 100); kel[v >= 100 ? 4 : v >= 80 ? 3 : v >= 60 ? 2 : v >= 40 ? 1 : 0]++; });
  const kelN = ['0–39', '40–59', '60–79', '80–99', '100'], kelW = ['#d64545', '#e07b2e', '#d9a21b', '#5aa34a', '#1d8a4f'], kmax = Math.max(1, ...kel);
  const saya = mySid ? rank.findIndex(r => r.sid === mySid) : -1;
  return `${saya >= 0 ? `<div class="c" style="text-align:center"><div class="mu">Hasil Anda</div><div style="font-size:52px;font-weight:800;color:var(--p)">${rank[saya].poin}</div><div>poin · ${rank[saya].benar} dari ${n} benar</div><div style="font-weight:700;margin-top:4px">Peringkat ${saya + 1} dari ${N}</div></div>` : ''}
    <div class="stats"><div><b>${N}</b><span>Peserta</span></div><div><b>${n}</b><span>Soal</span></div><div><b>${rata}%</b><span>Rata-rata benar</span></div><div><b>${rank[0] ? rank[0].poin : 0}</b><span>Poin tertinggi</span></div></div>
    <div class="c"><h2>🏆 Peringkat</h2>${rankingHtml(rank, mySid ? 10 : 100, mySid)}</div>
    <div class="c"><h2>📊 Persentase benar per soal</h2>
      <div class="kvert">${perSoal.map((v, i) => `<div class="kv" title="Soal ${i + 1}: ${v}%"><span>${v}%</span><i style="height:${Math.max(v, 2)}%;background:${v >= 80 ? '#1d8a4f' : v >= 50 ? '#d9a21b' : '#d64545'}"></i><small>${i + 1}</small></div>`).join('')}</div>
      ${sulit >= 0 && N ? `<div class="mu" style="margin-top:8px">Soal tersulit: no. ${sulit + 1} (<span class="${k.soal[sulit].qAr ? 'ar' : ''}">${esc(k.soal[sulit].q)}</span>), ${perSoal[sulit]}% benar.</div>` : ''}</div>
    <div class="c"><h2>📈 Sebaran nilai peserta</h2>${kel.map((v, i) => `<div class="kd"><div class="kdl" style="min-width:64px">${kelN[i]}</div><div class="kdb"><i style="width:${v / kmax * 100}%;background:${kelW[i]}"></i><b>${v}</b></div></div>`).join('')}</div>`;
}
function teksHasilKuis(k, jawab) {
  const rank = skorKuis(k, jawab), n = k.soal.length, N = rank.length;
  const rata = N ? Math.round(rank.reduce((a, r) => a + r.benar, 0) / N / n * 100) : 0;
  const med = ['🥇', '🥈', '🥉'];
  return [`*🎮 Hasil Kuis Bareng*`, `${namaKelas(k.kid)} · ${k.judul}`, fmtWaktu(k.t), '',
    `👥 ${N} peserta · 📝 ${n} soal · ✅ rata-rata benar ${rata}%`, '',
    ...rank.map((r, i) => `${med[i] || (i + 1) + '.'} ${r.nama} — ${r.poin} poin (${r.benar}/${n})`), '', 'Baarakallahu fiikum 🤲'].join('\n');
}

// ---------- level soal: pengecoh acak / agak mirip / sangat mirip ----------
const LEVEL_KUIS = { 1: ['Mudah', 'Pilihan jawaban acak'], 2: ['Sedang', 'Pilihan jawaban agak mirip'], 3: ['Sulit', 'Pilihan jawaban sangat mirip'] };
function jarakKata(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
// Kemiripan dua kata Arab (tanpa harakat): huruf yang sama, panjang, awal & akhir kata
function miripKata(w, x) {
  const a = norm(w.kata).replace(/^ال/, ''), b = norm(x.kata).replace(/^ال/, '');
  if (!a || !b) return 0;
  const sa = new Set(a), sb = new Set(b), sama = [...sa].filter(c => sb.has(c)).length;
  let s = 1 - jarakKata(a, b) / Math.max(a.length, b.length);
  s += 0.6 * sama / new Set([...sa, ...sb]).size;
  if (a[0] === b[0]) s += 0.15;
  if (a[a.length - 1] === b[b.length - 1]) s += 0.1;
  if (a.length === b.length) s += 0.1;
  if (w.jenis === x.jenis) s += 0.25;
  return s;
}
function buatSoalKuis(w, tipe, level) { return buatSoal(w, tipe, level); }
// ---------- siapa salah & jawaban tiap peserta ----------
const namaJawab = j => j.nama || (muridById(j.sid || j.id) || {}).nama || '?';
function salahSoal(k, i, jawab) {
  const s = k.soal[i], salah = [], kosong = [];
  jawab.forEach(j => { const x = (j.a || {})[i]; if (!x) kosong.push(namaJawab(j)); else if (x.p !== s.j) salah.push({ nama: namaJawab(j), p: x.p }); });
  salah.sort((a, b) => a.nama.localeCompare(b.nama, 'id')); kosong.sort((a, b) => a.localeCompare(b, 'id'));
  return { salah, kosong };
}
function salahSoalHtml(k, i, jawab) {
  const s = k.soal[i], { salah, kosong } = salahSoal(k, i, jawab);
  if (!jawab.length) return '';
  return `<div class="c"><h2>${salah.length ? `❌ Yang salah (${salah.length})` : '🎉 Tidak ada yang salah'}</h2>
    ${salah.length ? `<div class="chips">${salah.map(x => `<span class="tag ksal">${esc(x.nama)} · <b style="color:${WARNA_OPSI[x.p]}">${HURUF_OPSI[x.p]}</b> <span class="${s.oAr ? 'ar' : ''}">${esc(s.opsi[x.p] || '')}</span></span>`).join('')}</div>` : ''}
    ${kosong.length ? `<div class="mu" style="margin-top:8px">⏰ Tidak menjawab (${kosong.length}): ${kosong.map(esc).join(', ')}</div>` : ''}</div>`;
}
// Kotak kecil per soal: ✅ benar, ❌ salah, ⏰ tidak menjawab
function kotakJawab(k, j) {
  return k.soal.map((s, i) => { const x = (j.a || {})[i]; return `<span class="kbx ${!x ? 'kos' : x.p === s.j ? 'ok' : 'no'}" title="Soal ${i + 1}">${i + 1}</span>`; }).join('');
}
function jawabanPesertaHtml(k, jawab) {
  const rank = skorKuis(k, jawab), n = k.soal.length;
  if (!rank.length) return '';
  return `<div class="c"><h2>📋 Jawaban setiap peserta</h2><div class="mu" style="margin-bottom:6px">🟩 benar · 🟥 salah · ⬜ tidak menjawab. Ketuk nama untuk melihat jawabannya satu per satu.</div>
    ${rank.map(r => { const j = jawab.find(x => (x.sid || x.id) === r.sid) || {}; return `<div class="row" data-peserta="${esc(r.sid)}" style="flex-wrap:wrap"><div class="g" style="min-width:120px"><b>${esc(r.nama)}</b><div class="mu">${r.benar}/${n} benar · ${r.poin} poin</div></div><div class="kbxs">${kotakJawab(k, j)}</div></div>`; }).join('')}</div>`;
}
function salahPerSoalHtml(k, jawab) {
  if (!jawab.length) return '';
  return `<div class="c"><h2>❌ Yang salah di setiap soal</h2>${k.soal.map((s, i) => {
    const { salah, kosong } = salahSoal(k, i, jawab);
    return `<details class="ksoal"><summary><b>${i + 1}.</b> <span class="${s.qAr ? 'ar' : ''}">${esc(s.q)}</span> → <span class="${s.oAr ? 'ar' : ''}">${esc(s.opsi[s.j])}</span> <span class="mu">· ${salah.length} salah${kosong.length ? `, ${kosong.length} tidak menjawab` : ''}</span></summary>
      ${salah.length ? salah.map(x => `<div class="mu">❌ ${esc(x.nama)} memilih <span class="${s.oAr ? 'ar' : ''}" style="color:var(--rd)">${esc(s.opsi[x.p] || '')}</span></div>`).join('') : '<div class="mu">🎉 Semua yang menjawab benar.</div>'}
      ${kosong.length ? `<div class="mu">⏰ Tidak menjawab: ${kosong.map(esc).join(', ')}</div>` : ''}</details>`;
  }).join('')}</div>`;
}
function detailJawabanHtml(k, j) {
  return k.soal.map((s, i) => {
    const x = (j.a || {})[i], ok = x && x.p === s.j;
    return `<div class="kjaw ${ok ? 'ok' : 'no'}"><div class="mu">${i + 1}. ${esc(s.tanya)}</div><div class="${s.qAr ? 'ar' : ''}" style="font-weight:600;${s.qAr ? 'font-size:24px' : ''}">${esc(s.q)}</div>
      <div>${ok ? '✅' : x ? '❌' : '⏰'} ${x ? `Jawaban: <span class="${s.oAr ? 'ar' : ''}" style="${s.oAr ? 'font-size:22px;' : ''}color:${ok ? 'var(--ok)' : 'var(--rd)'}">${esc(s.opsi[x.p] || '')}</span>` : 'Tidak menjawab'}</div>
      ${ok ? '' : `<div class="mu">Yang benar: <span class="${s.oAr ? 'ar' : ''}" style="${s.oAr ? 'font-size:22px;' : ''}color:var(--ok)">${esc(s.opsi[s.j])}</span></div>`}</div>`;
  }).join('');
}
function bukaJawabanPeserta(k, jawab, sid) {
  const j = jawab.find(x => (x.sid || x.id) === sid); if (!j) return;
  const r = skorKuis(k, jawab).find(x => x.sid === sid) || { benar: 0, poin: 0 };
  bukaSheet(`<h2>📝 ${esc(namaJawab(j))}</h2><div class="mu" style="margin-bottom:8px">${r.benar} dari ${k.soal.length} benar · ${r.poin} poin</div>
    ${detailJawabanHtml(k, j)}<button class="o w100" id="pjTutup" style="margin-top:10px">Tutup</button>`);
  $('#pjTutup').onclick = tutupSheet;
}
function pasangJawabanPeserta(k, jawab) { $$('[data-peserta]').forEach(r => r.onclick = () => bukaJawabanPeserta(k, jawab, r.dataset.peserta)); }
// Simpan hasil kuis ke riwayat setiap peserta (dari HP guru), sekali per peserta
async function simpanHasilKuis(k, jawab) {
  const n = k.soal.length; if (!n) return;
  for (const j of jawab) {
    const sid = j.sid || j.id, id = 'kuis_' + k.id + '_' + sid;
    if (!Object.keys(j.a || {}).length || HASIL.some(h => h.id === id)) continue;
    const benar = k.soal.filter((s, i) => ((j.a || {})[i] || {}).p === s.j).length;
    const salah = [...new Set(k.soal.filter((s, i) => ((j.a || {})[i] || {}).p !== s.j).map(s => s.w).filter(Boolean))].slice(0, 100);
    try { await fb.db.collection('hasil').doc(id).set({ sid, uid: ME.uid, t: Date.now(), mode: 'kuis', sumber: k.judul, benar, total: n, nilai: Math.round(benar / n * 100), salah }); } catch (e) { }
  }
}

// ---------- GURU: daftar & buat kuis ----------
let KZ = { kid: '', sumber: 'semua', tipe: 'campur', n: 10, dur: 20, level: 1, mode: 'bersama' };
function viewKuisGuru(o) {
  live = () => viewKuisGuru(); ingat();
  if (o) Object.assign(KZ, o);
  const ks = urutKelas();
  if (!KZ.kid || !kelasById(KZ.kid)) KZ.kid = AKTIF || (ks[0] || {}).id || '';
  if (AKTIF && KZ.kid !== AKTIF) KZ.kid = AKTIF;
  const mats = materiUntuk(KZ.kid);
  if (KZ.sumber !== 'semua' && !mats.some(m => 'm:' + m.id === KZ.sumber)) KZ.sumber = 'semua';
  const pool = KZ.sumber === 'semua' ? kataUntuk(KZ.kid) : kataMateri(KZ.sumber.slice(2));
  const daftar = KUIS.filter(k => !AKTIF || k.kid === AKTIF).sort((a, b) => b.t - a.t);
  const jalan = daftar.filter(k => k.aktif);
  say(`<h2>🎮 Kuis Bareng</h2>
    <div class="mu" style="margin-bottom:8px">Semua peserta menjawab soal yang sama di HP masing-masing, dalam waktu yang sama. Hasilnya tampil sebagai diagram dan angka. Layar ini bisa ditampilkan ke proyektor/TV.</div>
    ${jalan.map(k => `<div class="c" style="border-color:var(--p)"><b>▶️ Sedang berjalan:</b> ${esc(k.judul)} <span class="mu">· ${esc(namaKelas(k.kid))}</span><button class="w100" data-buka="${k.id}" style="margin-top:8px">Buka layar kuis</button></div>`).join('')}
    <div class="c"><h2>Buat kuis baru</h2>
      ${ks.length > 1 && !AKTIF ? `<label>Kelas</label><select id="kzK">${ks.map(k => `<option value="${k.id}" ${k.id === KZ.kid ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select>` : `<div class="mu">Kelas: <b>${esc(namaKelas(KZ.kid))}</b></div>`}
      <label>Kosakata dari</label><select id="kzS"><option value="semua">Semua kosakata kelas</option>${mats.map(m => `<option value="m:${m.id}" ${'m:' + m.id === KZ.sumber ? 'selected' : ''}>${esc(m.judul)}</option>`).join('')}</select>
      <div class="mu" style="margin-top:4px">${pool.length} kata</div>
      <label>Jenis soal</label>
      <div class="chips" id="kzT">${[['campur', 'Campuran'], ['arti', 'Tebak arti'], ['kata', 'Tebak kata Arab']].map(([v, n]) => `<button data-v="${v}" class="${v === KZ.tipe ? 'on' : ''}">${n}</button>`).join('')}</div>
      <label>Jumlah soal</label>
      <div class="chips" id="kzN">${[5, 10, 15, 20].map(n => `<button data-v="${n}" class="${n === KZ.n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <label>Cara main</label>
      <div class="chips" id="kzM"><button data-v="bersama" class="${KZ.mode === 'bersama' ? 'on' : ''}">👥 Bersama</button><button data-v="mandiri" class="${KZ.mode === 'mandiri' ? 'on' : ''}">🧍 Masing-masing</button></div>
      <div class="mu" style="margin-top:4px">${KZ.mode === 'mandiri' ? 'Setiap peserta menjawab dengan kecepatannya sendiri, <b>tanpa batas waktu</b>. Setelah menjawab, peserta langsung melihat benar/salah lalu lanjut ke soal berikutnya. Guru melihat kemajuan semua peserta dan menutup kuis bila sudah selesai.' : 'Semua peserta mengerjakan soal yang sama pada waktu yang sama, dengan batas waktu. Guru memandu dari soal ke soal.'}</div>
      ${KZ.mode === 'bersama' ? `<label>Waktu per soal</label>
      <div class="chips" id="kzD">${[10, 20, 30, 45].map(n => `<button data-v="${n}" class="${n === KZ.dur ? 'on' : ''}">${n} detik</button>`).join('')}</div>` : ''}
      <label>Level</label>
      <div class="chips" id="kzL">${[1, 2, 3].map(v => `<button data-v="${v}" class="${v === KZ.level ? 'on' : ''}">${v}. ${LEVEL_KUIS[v][0]}</button>`).join('')}</div>
      <div class="mu" style="margin-top:4px">${esc(LEVEL_KUIS[KZ.level][1])}${KZ.level > 1 ? ' (kata yang hurufnya mirip, supaya lebih menantang)' : ''}</div>

      <button class="w100" id="kzBuat" style="margin-top:14px" ${!KZ.kid || pool.length < 4 || KATA.length < 4 ? 'disabled' : ''}>🎮 Buat kuis & buka ruang tunggu</button>
      ${!KZ.kid ? '<div class="mu" style="margin-top:6px">Buat kelas dulu di ⚙️ Atur.</div>' : pool.length < 4 ? '<div class="mu" style="margin-top:6px">Kosakata di pilihan ini kurang dari 4.</div>' : ''}
    </div>
    <div class="c"><h2>Riwayat kuis</h2><div class="mu" style="margin-bottom:4px">Kuis yang sudah selesai tetap tersimpan di sini beserta semua jawaban peserta.</div>${daftar.filter(k => !k.aktif).length ? daftar.filter(k => !k.aktif).slice(0, 30).map(k => `<div class="row" data-buka="${k.id}"><div class="g"><b>${esc(k.judul)}</b><div class="mu">${esc(namaKelas(k.kid))} · ${fmtWaktu(k.t)} · ${(k.soal || []).length} soal${k.level > 1 ? ' · level ' + esc(LEVEL_KUIS[k.level][0]) : ''}${k.mode === 'mandiri' ? ' · masing-masing' : ''}</div></div><span class="f0">›</span></div>`).join('') : '<div class="empty">Belum ada kuis.</div>'}</div>`);
  if ($('#kzK')) $('#kzK').onchange = e => viewKuisGuru({ kid: e.target.value, sumber: 'semua' });
  $('#kzS').onchange = e => viewKuisGuru({ sumber: e.target.value });
  $$('#kzT button').forEach(b => b.onclick = () => viewKuisGuru({ tipe: b.dataset.v }));
  $$('#kzN button').forEach(b => b.onclick = () => viewKuisGuru({ n: +b.dataset.v }));
  $$('#kzD button').forEach(b => b.onclick = () => viewKuisGuru({ dur: +b.dataset.v }));
  $$('#kzL button').forEach(b => b.onclick = () => viewKuisGuru({ level: +b.dataset.v }));
  $$('#kzM button').forEach(b => b.onclick = () => viewKuisGuru({ mode: b.dataset.v }));
  $$('[data-buka]').forEach(b => b.onclick = () => viewKuisHost(b.dataset.buka));
  $('#kzBuat').onclick = async () => {
    const pool2 = acak(KZ.sumber === 'semua' ? kataUntuk(KZ.kid) : kataMateri(KZ.sumber.slice(2)));
    const soal = [];
    for (const w of pool2) {
      if (soal.length >= KZ.n) break;
      const tipeList = KZ.tipe === 'campur' ? acak(['arti', 'kata']) : [KZ.tipe];
      for (const t of tipeList) {
        if (!TIPE[t].ok(w)) continue;
        const s = buatSoalKuis(w, t, KZ.level); if (!s) continue;
        soal.push({ tanya: s.tanya, q: s.q, qAr: s.qAr, opsi: s.opsi, oAr: s.oAr, j: s.opsi.indexOf(s.jawab), w: w.id }); break;
      }
    }
    if (soal.length < 1) return toast('Tidak ada soal yang bisa dibuat dari pilihan ini.');
    const judulK = KZ.sumber === 'semua' ? 'Semua kosakata' : ((MATERI.find(m => 'm:' + m.id === KZ.sumber) || {}).judul || 'Materi');
    $('#kzBuat').disabled = true;
    try {
      // Kuis lama kelas ini yang masih terbuka ditutup dulu
      const b = fb.db.batch();
      KUIS.filter(k => k.aktif && k.kid === KZ.kid).forEach(k => b.update(fb.db.collection('kuis').doc(k.id), { aktif: false, status: 'selesai' }));
      const ref = fb.db.collection('kuis').doc();
      b.set(ref, { kid: KZ.kid, judul: judulK, soal, dur: KZ.dur, level: KZ.level, mode: KZ.mode, status: 'tunggu', i: 0, aktif: true, t: Date.now(), guru: ME.uid });
      await b.commit();
      viewKuisHost(ref.id);
    } catch (e) { toast('Gagal membuat kuis: ' + errTeks(e)); $('#kzBuat').disabled = false; }
  };
}

// ---------- GURU: layar kuis (bisa ditampilkan ke proyektor) ----------
function viewKuisHost(id) {
  tutupKuis(); live = null; diKuis = id; ingat('kuisH', id);
  let K = null, J = [], otomatis = false, hasilT = 0, maju = false, sudahSimpan = false;
  const ref = fb.db.collection('kuis').doc(id);
  const ubah = d => ref.update(d).catch(e => toast(errTeks(e)));
  const render = baru => {
    if (kuisTimer) { clearInterval(kuisTimer); kuisTimer = null; }
    if (!K) return say('<div class="empty">Memuat kuis…</div>');
    const n = K.soal.length, kembali = `<button class="o sm" id="kBack">‹ Kuis</button>`;
    const peserta = J.length;
    if (K.status === 'tunggu') {
      say(`${kembali}<div class="c" style="text-align:center"><div class="mu">${esc(namaKelas(K.kid))}</div><h2 style="margin:4px 0">🎮 ${esc(K.judul)}</h2>
          <div class="mu">${n} soal · ${K.mode === 'mandiri' ? 'masing-masing, tanpa batas waktu' : K.dur + ' detik per soal'} · level ${esc((LEVEL_KUIS[K.level || 1] || LEVEL_KUIS[1])[0])}</div>
          <div style="font-size:54px;font-weight:800;color:var(--p);margin-top:10px">${peserta}</div><div>peserta sudah bergabung</div>
          <div class="mu" style="margin-top:6px">Minta murid membuka aplikasi. Tombol <b>🎮 Ikut kuis</b> muncul otomatis di layar mereka.</div></div>
        <div class="c"><div class="chips">${J.map(j => `<span class="tag" style="font-size:14px;padding:4px 10px">${esc(j.nama || '')}</span>`).join('') || '<span class="mu">Menunggu peserta…</span>'}</div></div>
        <button class="w100" id="kMulai" ${peserta ? '' : 'disabled'}>▶️ Mulai kuis</button>
        <button class="o w100" id="kBatal" style="margin-top:8px">Batalkan kuis</button>`);
      $('#kMulai').onclick = () => { otomatis = false; ubah(K.mode === 'mandiri' ? { status: 'jalan', mulai: Date.now() } : { status: 'soal', i: 0, mulai: Date.now() }); };
      $('#kBatal').onclick = async () => { if (!confirm('Batalkan dan hapus kuis ini?')) return; await hapusKuis(id); viewKuisGuru(); };
    } else if (K.status === 'jalan') {
      // Mode masing-masing: kemajuan setiap peserta, langsung diperbarui
      const rank = skorKuis(K, J), selesai = J.filter(j => Object.keys(j.a || {}).length >= n).length;
      say(`<div class="c" style="text-align:center"><div class="mu">${esc(namaKelas(K.kid))} · 🧍 masing-masing</div><h2 style="margin:4px 0">🎮 ${esc(K.judul)}</h2></div>
        <div class="stats"><div><b>${peserta}</b><span>Peserta</span></div><div><b>${selesai}/${peserta}</b><span>Sudah selesai</span></div></div>
        <div class="c"><h2>⏳ Kemajuan peserta</h2>${rank.map(r => { const j = J.find(x => (x.sid || x.id) === r.sid) || {}, sdh = Object.keys(j.a || {}).length;
          return `<div class="row" data-peserta="${esc(r.sid)}" style="flex-wrap:wrap"><div class="g" style="min-width:120px"><b>${esc(r.nama)}</b> ${sdh >= n ? '✅' : ''}<div class="mu">${sdh}/${n} dijawab · ${r.benar} benar</div></div><div class="kbxs">${kotakJawab(K, j)}</div></div>`; }).join('') || '<div class="empty">Belum ada peserta.</div>'}</div>
        ${salahPerSoalHtml(K, J)}
        ${peserta && selesai >= peserta ? '<div class="c" style="text-align:center;border-color:var(--ok)">🎉 Semua peserta sudah selesai.</div>' : ''}
        <button class="w100" id="kTutup">🏁 Tutup kuis & tampilkan hasil</button>`);
      pasangJawabanPeserta(K, J);
      $('#kTutup').onclick = () => { if (peserta && selesai < peserta && !confirm(`Masih ada ${peserta - selesai} peserta yang belum selesai. Tutup kuis sekarang?`)) return; ubah({ status: 'selesai', aktif: false }); };
    } else if (K.status === 'soal') {
      const s = K.soal[K.i], sudah = J.filter(j => (j.a || {})[K.i]).length;
      const sisa = () => Math.max(0, Math.ceil(((K.mulai || Date.now()) + K.dur * 1000 - Date.now()) / 1000));
      say(`<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${K.i / n * 100}%"></i></div><span class="f0 mu">Soal ${K.i + 1}/${n}</span></div>
        <div class="soal"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}">${esc(s.q)}</div></div>
        <div class="kopsi">${s.opsi.map((o, p) => `<div style="background:${WARNA_OPSI[p]}"><span>${HURUF_OPSI[p]}</span><span class="${s.oAr ? 'ar' : ''}">${esc(o)}</span></div>`).join('')}</div>
        <div class="stats" style="margin-top:10px"><div><b id="kSisa">${sisa()}</b><span>detik tersisa</span></div><div><b>${sudah}/${peserta}</b><span>sudah menjawab</span></div></div>
        <button class="w100" id="kBuka">⏭ Tampilkan jawaban</button>
        <button class="o w100" id="kHenti" style="margin-top:8px">⏹ Hentikan kuis</button>`);
      $('#kBuka').onclick = () => ubah({ status: 'hasil' });
      const cek = () => {
        const t = sisa(); if ($('#kSisa')) $('#kSisa').textContent = t;
        if (!otomatis && (t <= 0 || (peserta && sudah >= peserta))) { otomatis = true; ubah({ status: 'hasil' }); }
      };
      cek(); kuisTimer = setInterval(cek, 500);
    } else if (K.status === 'hasil') {
      const s = K.soal[K.i], akhir = K.i + 1 >= n;
      say(`<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${(K.i + 1) / n * 100}%"></i></div><span class="f0 mu">Soal ${K.i + 1}/${n}</span></div>
        <div class="soal" style="padding:6px"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}" style="${s.qAr ? 'font-size:32px' : ''}">${esc(s.q)}</div></div>
        <div class="c">${diagramOpsi(K, K.i, J)}</div>
        ${salahSoalHtml(K, K.i, J)}
        <div class="c"><h2>🏆 Sementara</h2>${rankingHtml(skorKuis(K, J, K.i + 1), 5)}</div>
        ${K.auto ? `<div class="c" style="text-align:center;border-color:var(--p)">⏩ ${akhir ? 'Hasil akhir' : 'Soal berikutnya'} dalam <b id="kJeda">6</b> detik<br><button class="o sm" id="kAutoOff" style="margin-top:6px">⏸ Matikan lanjut otomatis</button></div>` : ''}
        <button class="w100" id="kLanjut">${akhir ? '🏁 Lihat hasil akhir' : 'Soal berikutnya →'}</button>
        ${akhir ? '' : '<button class="o w100" id="kHenti" style="margin-top:8px">⏹ Hentikan kuis</button>'}`);
      const lanjut = () => { if (maju) return; maju = true; otomatis = false; ubah(akhir ? { status: 'selesai', aktif: false } : { status: 'soal', i: K.i + 1, mulai: Date.now() }); };
      $('#kLanjut').onclick = lanjut;
      if (baru) { bunyi('benar'); hasilT = Date.now(); maju = false; }
      if (K.auto) {
        $('#kAutoOff').onclick = () => ubah({ auto: false });
        const cekJeda = () => { const t = Math.max(0, Math.ceil((hasilT + 6000 - Date.now()) / 1000)); if ($('#kJeda')) $('#kJeda').textContent = t; if (t <= 0) lanjut(); };
        cekJeda(); kuisTimer = setInterval(cekJeda, 300);
      }
    } else {
      say(`${kembali}<div class="c" style="text-align:center"><div class="mu">${esc(namaKelas(K.kid))} · ${fmtWaktu(K.t)}</div><h2 style="margin:4px 0">🏁 ${esc(K.judul)}</h2></div>
        ${hasilAkhirHtml(K, J)}
        ${jawabanPesertaHtml(K, J)}
        ${salahPerSoalHtml(K, J)}
        <button class="w100" id="kWA" style="background:#1d7a46">📲 Bagikan hasil ke WhatsApp</button>
        <button class="o w100" id="kHapus" style="margin-top:8px">🗑 Hapus kuis ini</button>`);
      $('#kWA').onclick = () => bukaWA(teksHasilKuis(K, J));
      pasangJawabanPeserta(K, J);
      if (!sudahSimpan && J.length) { sudahSimpan = true; simpanHasilKuis(K, J); }
      $('#kHapus').onclick = async () => { if (!confirm('Hapus kuis ini beserta semua jawabannya?')) return; await hapusKuis(id); viewKuisGuru(); };
    }
    if ($('#kBack')) $('#kBack').onclick = () => { tutupKuis(); viewKuisGuru(); };
    // Berhenti di tengah: hasil akhir dihitung dari soal yang jawabannya sudah dibuka
    if ($('#kHenti')) $('#kHenti').onclick = async () => {
      const dimainkan = K.status === 'hasil' ? K.i + 1 : K.i;
      if (!dimainkan) {
        if (!confirm('Hentikan kuis? Belum ada soal yang selesai, jadi kuis ini akan dihapus.')) return;
        await hapusKuis(id); return viewKuisGuru();
      }
      if (!confirm(`Hentikan kuis sekarang? Hasil akhir dihitung dari ${dimainkan} soal yang sudah selesai.`)) return;
      otomatis = true;
      ubah({ soal: K.soal.slice(0, dimainkan), status: 'selesai', aktif: false, i: dimainkan - 1 });
    };
  };
  let lastKey = '';
  const segar = () => { const key = K ? K.status + K.i : ''; if (key !== lastKey) { lastKey = key; render(true); return; } if (K && (K.status !== 'selesai' || !$('#sheet') || $('#sheet').style.display !== 'flex')) render(false); };
  kuisUnsub.push(ref.onSnapshot(d => { K = d.exists ? Object.assign({ id: d.id }, d.data()) : null; if (!K) { tutupKuis(); return viewKuisGuru(); } segar(); }, e => toast(errTeks(e))));
  kuisUnsub.push(ref.collection('jawab').onSnapshot(s => { J = s.docs.map(d => Object.assign({ id: d.id }, d.data())); segar(); }, e => toast(errTeks(e))));
  render();
}
async function hapusKuis(id) {
  try {
    const ref = fb.db.collection('kuis').doc(id), s = await ref.collection('jawab').get();
    await hapusDocs(s.docs.map(d => d.ref || ref.collection('jawab').doc(d.id)));
    await ref.delete();
    toast('Kuis dihapus');
  } catch (e) { toast('Gagal menghapus: ' + errTeks(e)); }
}

// ---------- MURID ----------
function banKuis() {
  let el = $('#kBan');
  const k = ROLE === 'murid' && !diKuis && $('#nav').style.display !== 'none' ? KUIS_AKTIF[0] : null;
  if (!k) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('button'); el.id = 'kBan'; document.body.appendChild(el); }
  el.innerHTML = `🎮 Kuis bareng dimulai! <b>Ikut sekarang ›</b>`;
  el.style.display = 'block';
  el.onclick = () => viewKuisMurid(k.id);
}
function viewKuisMurid(id) {
  tutupKuis(); live = null; diKuis = id; banKuis(); ingat('kuisM', id);
  $$('#navIn button').forEach(b => b.classList.remove('on'));
  let K = null, J = [], lihat = -1, lihatT = 0, kirim = false, simpanHasil = false, umpan = null;
  const ref = fb.db.collection('kuis').doc(id), saya = ref.collection('jawab').doc(ME.sid);
  const m = muridById(ME.sid);
  let gabung = false;
  const coba = () => { if (gabung || !K || K.status === 'selesai') return; gabung = true; saya.get().then(d => d.exists ? null : saya.set({ sid: ME.sid, nama: m ? m.nama : '', t: Date.now(), a: {} })).catch(e => toast('Gagal bergabung: ' + errTeks(e))); };
  const keluar = () => { tutupKuis(); keTab(curTab || 'materi'); };
  const render = () => {
    if (kuisTimer) { clearInterval(kuisTimer); kuisTimer = null; }
    if (!K) return say('<div class="empty">Memuat kuis…</div>');
    const n = K.soal.length, aku = J.find(j => (j.sid || j.id) === ME.sid) || { a: {} };
    const tutup = `<button class="o sm" id="kKeluar">‹ Keluar</button>`;
    if (K.status === 'tunggu') {
      say(`${tutup}<div class="c" style="text-align:center;padding:24px 12px"><div style="font-size:48px">🎮</div><h2>${esc(K.judul)}</h2>
        <div class="mu">${n} soal · ${K.dur} detik per soal</div>
        <div style="margin-top:14px;font-weight:700">✓ Anda sudah bergabung</div><div class="mu">Menunggu guru memulai kuis… (${J.length} peserta)</div></div>`);
    } else if (K.status === 'jalan') {
      // Mode masing-masing: tanpa batas waktu, lanjut sendiri
      const sdh = Object.keys(aku.a || {}).length;
      if (umpan) {
        const s = K.soal[umpan.i], ok = umpan.p === s.j;
        say(`<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${(umpan.i + 1) / n * 100}%"></i></div><span class="f0 mu">${umpan.i + 1}/${n}</span>${tutup}</div>
          <div class="c" style="text-align:center;background:${ok ? 'var(--okb)' : 'var(--rdb)'}"><div style="font-size:40px">${ok ? '✅' : '❌'}</div><h2 style="margin:2px 0">${ok ? 'Benar!' : 'Kurang tepat'}</h2>
            ${ok ? '' : `<div>Jawaban yang benar: <span class="${s.oAr ? 'ar' : ''}" style="${s.oAr ? 'font-size:26px;' : 'font-weight:700;'}color:var(--ok)">${esc(s.opsi[s.j])}</span></div>`}</div>
          <div class="soal" style="padding:6px"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}" style="${s.qAr ? 'font-size:32px' : ''}">${esc(s.q)}</div></div>
          <button class="w100" id="kNext">${umpan.i + 1 < n ? 'Soal berikutnya →' : 'Selesai'}</button>`);
        $('#kNext').onclick = () => { umpan = null; render(); };
      } else if (sdh >= n || kirim) {
        const benar = K.soal.filter((s, i) => ((aku.a || {})[i] || {}).p === s.j).length;
        say(`${tutup}<div class="c" style="text-align:center;padding:20px 12px"><div style="font-size:44px">${kirim ? '📨' : '🎉'}</div><h2>${kirim ? 'Mengirim…' : 'Anda sudah menjawab semua soal'}</h2>
          ${kirim ? '' : `<div style="font-size:44px;font-weight:800;color:var(--p)">${benar}/${n}</div><div>jawaban benar</div><div class="mu" style="margin-top:6px">Tunggu guru menutup kuis untuk melihat peringkat.</div>`}</div>
          ${kirim ? '' : `<div class="c"><h2>📝 Jawaban Anda</h2>${detailJawabanHtml(K, aku)}</div>`}`);
      } else {
        const i = K.soal.findIndex((_, x) => !(aku.a || {})[x]), s = K.soal[i];
        if (lihat !== 'm' + i) { lihat = 'm' + i; lihatT = Date.now(); }
        say(`<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${i / n * 100}%"></i></div><span class="f0 mu">${i + 1}/${n}</span>${tutup}</div>
          <div class="soal"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}">${esc(s.q)}</div></div>
          <div class="kopsi pilih" id="kOpsi">${s.opsi.map((o, p) => `<button data-p="${p}" style="background:${WARNA_OPSI[p]}"><span>${HURUF_OPSI[p]}</span><span class="${s.oAr ? 'ar' : ''}">${esc(o)}</span></button>`).join('')}</div>
          <div class="mu" style="text-align:center;margin-top:8px">⏳ Tanpa batas waktu. Kerjakan dengan tenang.</div>`);
        $$('#kOpsi button').forEach(b => b.onclick = () => {
          if (kirim) return;
          kirim = true; const p = +b.dataset.p, d = Date.now() - lihatT;
          saya.set({ a: { [i]: { p, d } } }, { merge: true })
            .then(() => { kirim = false; umpan = { i, p }; bunyi(p === s.j ? 'benar' : 'salah'); render(); })
            .catch(e => { kirim = false; toast('Jawaban gagal terkirim: ' + errTeks(e)); render(); });
          render();
        });
      }
    } else if (K.status === 'soal') {
      const s = K.soal[K.i], x = (aku.a || {})[K.i];
      if (lihat !== K.i) { lihat = K.i; lihatT = Date.now(); kirim = false; }
      const sisa = () => Math.max(0, Math.ceil((lihatT + K.dur * 1000 - Date.now()) / 1000));
      if (x || kirim) {
        say(`<div class="c" style="text-align:center;padding:28px 12px"><div style="font-size:44px">📨</div><h2>Jawaban terkirim</h2><div class="mu">Soal ${K.i + 1}/${n}. Tunggu semua teman menjawab…</div></div>${tutup}`);
      } else {
        say(`<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${K.i / n * 100}%"></i></div><span class="f0 mu">${K.i + 1}/${n}</span><b class="f0" id="kSisa" style="min-width:34px;text-align:right">${sisa()}</b><button class="o sm f0" id="kKeluar">Keluar</button></div>
          <div class="soal"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}">${esc(s.q)}</div></div>
          <div class="kopsi pilih" id="kOpsi">${s.opsi.map((o, p) => `<button data-p="${p}" style="background:${WARNA_OPSI[p]}"><span>${HURUF_OPSI[p]}</span><span class="${s.oAr ? 'ar' : ''}">${esc(o)}</span></button>`).join('')}</div>`);
        $$('#kOpsi button').forEach(b => b.onclick = () => {
          if (kirim || sisa() <= 0) return;
          kirim = true; const p = +b.dataset.p, d = Math.min(Date.now() - lihatT, K.dur * 1000);
          saya.set({ a: { [K.i]: { p, d } } }, { merge: true }).catch(e => { kirim = false; toast('Jawaban gagal terkirim: ' + errTeks(e)); render(); });
          render();
        });
        kuisTimer = setInterval(() => {
          const t = sisa(); if ($('#kSisa')) $('#kSisa').textContent = t;
          if (t <= 0) { clearInterval(kuisTimer); kuisTimer = null; say(`<div class="c" style="text-align:center;padding:28px 12px"><div style="font-size:44px">⏰</div><h2>Waktu habis</h2><div class="mu">Tunggu jawaban ditampilkan…</div></div>`); }
        }, 300);
      }
    } else if (K.status === 'hasil') {
      const s = K.soal[K.i], x = (aku.a || {})[K.i], p = poinJawab(K, K.i, x);
      const rank = skorKuis(K, J, K.i + 1), ke = rank.findIndex(r => r.sid === ME.sid);
      say(`<div class="c" style="text-align:center;background:${p ? 'var(--okb)' : 'var(--rdb)'}"><div style="font-size:40px">${p ? '✅' : x ? '❌' : '⏰'}</div>
          <h2 style="margin:2px 0">${p ? 'Benar! +' + p + ' poin' : x ? 'Kurang tepat' : 'Tidak menjawab'}</h2>
          <div class="mu">Total ${ke >= 0 ? rank[ke].poin : 0} poin · peringkat ${ke + 1} dari ${rank.length}</div></div>
        <div class="soal" style="padding:6px"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}" style="${s.qAr ? 'font-size:32px' : ''}">${esc(s.q)}</div></div>
        <div class="c">${diagramOpsi(K, K.i, J, ME.sid)}</div>
        <div class="mu" style="text-align:center">Tunggu soal berikutnya…</div>${tutup}`);
      if (lihat !== 'h' + K.i) { lihat = 'h' + K.i; bunyi(p ? 'benar' : 'salah'); }
    } else {
      const ikut = Object.keys(aku.a || {}).length;
      say(`${tutup}<div class="c" style="text-align:center"><h2 style="margin:4px 0">🏁 ${esc(K.judul)}</h2><div class="mu">Kuis selesai · ${fmtWaktu(K.t)}</div></div>${hasilAkhirHtml(K, J, ME.sid)}
        ${ikut ? `<div class="c"><h2>📝 Jawaban Anda</h2>${detailJawabanHtml(K, aku)}</div>` : '<div class="mu" style="text-align:center;margin-bottom:8px">Anda tidak ikut menjawab kuis ini.</div>'}
        <button class="o w100" id="kKeluar2">Kembali</button>`);
      $('#kKeluar2').onclick = keluar;
      if (lihat !== 'akhir') { lihat = 'akhir'; bunyi('selesai'); }
      // Simpan ke riwayat latihan murid (sekali per kuis)
      const kunci = 'arab-kuis-' + id;
      if (!simpanHasil && !localStorage.getItem(kunci) && Object.keys(aku.a || {}).length) {
        simpanHasil = true;
        const benar = K.soal.filter((s, i) => ((aku.a || {})[i] || {}).p === s.j).length;
        const salah = [...new Set(K.soal.filter((s, i) => ((aku.a || {})[i] || {}).p !== s.j).map(s => s.w).filter(Boolean))].slice(0, 100);
        fb.db.collection('hasil').doc('kuis_' + id + '_' + ME.sid).set({ sid: ME.sid, uid: ME.uid, t: Date.now(), mode: 'kuis', sumber: K.judul, benar, total: n, nilai: Math.round(benar / n * 100), salah })
          .then(() => localStorage.setItem(kunci, '1')).catch(() => { });
      }
    }
    if ($('#kKeluar')) $('#kKeluar').onclick = keluar;
  };
  let lastKey = '';
  const segar = () => {
    const key = K ? K.status + K.i : '';
    // Saat soal berjalan, layar tidak digambar ulang tiap ada teman menjawab
    if (key === lastKey && K && K.status === 'soal') return;
    lastKey = key; render();
  };
  kuisUnsub.push(ref.onSnapshot(d => { K = d.exists ? Object.assign({ id: d.id }, d.data()) : null; if (!K) { toast('Kuis ditutup guru'); return keluar(); } coba(); segar(); }, e => { toast(errTeks(e)); keluar(); }));
  kuisUnsub.push(ref.collection('jawab').onSnapshot(s => { J = s.docs.map(d => Object.assign({ id: d.id }, d.data())); if (K && K.status === 'jalan') { if (!umpan && !kirim && $('#kOpsi') === null) render(); } else if (K && K.status !== 'soal') render(); else if (K && K.status === 'soal' && kirim) render(); }, () => { }));
  render();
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
// ---------- laporan absensi untuk WhatsApp ----------
const IKON_ABS = { H: '✅', T: '⏰', I: '🙏', S: '🤒', A: '❌' };
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function teksLaporanAbsen(kid, tgl, h, catatan) {
  const ms = muridUntuk(kid), baris = [`📋 *Laporan Absensi*`, `*${namaKelas(kid)}*`, fmtTgl(tgl)];
  if (catatan && catatan.trim()) baris.push(`📖 ${catatan.trim()}`);
  Object.keys(ABS).forEach(k => {
    const nm = ms.filter(m => h[m.id] === k).map(m => m.nama);
    if (nm.length) baris.push('', `${IKON_ABS[k]} *${ABS[k]} (${nm.length})*`, ...nm.map((n, i) => `${i + 1}. ${n}`));
  });
  const belum = ms.filter(m => !h[m.id]).map(m => m.nama);
  if (belum.length) baris.push('', `⬜ *Belum diabsen (${belum.length})*`, ...belum.map((n, i) => `${i + 1}. ${n}`));
  const hadir = ms.filter(m => hadirK(h[m.id])).length;
  if (ms.length) baris.push('', `Kehadiran: *${hadir} dari ${ms.length}* (${Math.round(hadir / ms.length * 100)}%)`);
  return baris.join('\n');
}
function teksRekapBulan(kid, ym) {
  const [y, mo] = ym.split('-').map(Number), ms = muridUntuk(kid);
  const abs = ABSEN.filter(a => a.kelas === kid && tglA(a).startsWith(ym)).sort((a, b) => tglA(a).localeCompare(tglA(b)));
  const baris = [`📊 *Rekap Absensi ${BULAN_PANJANG[mo - 1]} ${y}*`, `*${namaKelas(kid)}*`, `${abs.length} pertemuan`, ''];
  ms.forEach((m, i) => {
    const v = abs.map(a => (a.h || {})[m.id]).filter(Boolean), c = k => v.filter(x => x === k).length, hadir = c('H') + c('T');
    const rinci = [['T', 'telat'], ['I', 'izin'], ['S', 'sakit'], ['A', 'alpa']].filter(([k]) => c(k)).map(([k, n]) => `${n} ${c(k)}`).join(', ');
    baris.push(`${i + 1}. ${m.nama}: hadir ${hadir}/${abs.length}${abs.length ? ` (${Math.round(hadir / abs.length * 100)}%)` : ''}${rinci ? ' · ' + rinci : ''}`);
  });
  return baris.join('\n');
}
const bukaWA = t => window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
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
      <button class="o w100" id="aWA" style="margin-top:8px" ${ms.length ? '' : 'disabled'}>📲 Bagikan laporan ke WhatsApp</button>
      ${doc ? '<button class="o w100" id="aHapus" style="margin-top:8px">Hapus absensi tanggal ini</button>' : ''}</div>
    <div class="c"><h2>Riwayat absensi</h2>
      <button class="o w100" id="aRekap" style="margin-bottom:6px">📲 Bagikan rekap bulan ${BULAN_PANJANG[+absenTgl.slice(5, 7) - 1]} ${absenTgl.slice(0, 4)}</button>${riw.map(a => { const v = Object.values(a.h || {}); return `<div class="row" data-t="${tglA(a)}"><div class="g"><b>${fmtTgl(tglA(a))}</b><div class="mu">${ringkasAbs(v)}${a.catatan ? ' · ' + esc(a.catatan) : ''}</div></div><span class="mu">›</span></div>`; }).join('') || '<div class="empty">Belum ada.</div>'}</div>`);
  $('#aTgl').onchange = e => { absenTgl = e.target.value || today(); absenDraft = null; viewAbsen(); };
  $('#aSemua').onclick = () => { ms.forEach(m => D.h[m.id] = 'H'); viewAbsen(); };
  $('#aCat').oninput = e => D.catatan = e.target.value;
  $$('.seg[data-sid] button').forEach(b => b.onclick = () => { const sid = b.parentElement.dataset.sid; D.h[sid] = b.dataset.k; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('#aHit').textContent = `${ringkasAbs(Object.values(D.h))} · Belum ${ms.length - Object.keys(D.h).filter(k => muridById(k)).length}`; });
  $$('#app .row[data-t]').forEach(r => r.onclick = () => { absenTgl = r.dataset.t; absenDraft = null; viewAbsen(); });
  $('#aSimpan').onclick = async () => {
    try { await fb.db.collection('absen').doc(docId).set({ kelas: kid, tgl: absenTgl, h: D.h, catatan: D.catatan.trim(), t: Date.now() }); toast('Absensi tersimpan'); setTimeout(viewAbsen, 300); } catch (e) { toast(errTeks(e)); }
  };
  // Bagikan apa yang tampil di layar; bila ada perubahan yang belum disimpan, simpan juga
  $('#aWA').onclick = () => {
    const berubah = !doc || JSON.stringify(doc.h || {}) !== JSON.stringify(D.h) || (doc.catatan || '') !== D.catatan.trim();
    bukaWA(teksLaporanAbsen(kid, absenTgl, D.h, D.catatan));
    if (berubah && Object.keys(D.h).length) fb.db.collection('absen').doc(docId).set({ kelas: kid, tgl: absenTgl, h: D.h, catatan: D.catatan.trim(), t: Date.now() }).then(() => toast('Absensi juga disimpan')).catch(e => toast(errTeks(e)));
  };
  $('#aRekap').onclick = () => {
    const ym = absenTgl.slice(0, 7);
    if (!ABSEN.some(a => a.kelas === kid && tglA(a).startsWith(ym))) return toast('Belum ada absensi tersimpan di bulan ini');
    bukaWA(teksRekapBulan(kid, ym));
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
// Hasil milik satu materi: lewat "mid", atau judul sumber yang diawali judul materi (latihan lama & kuis)
function hasilMateri(hs, m) { const j = String(m.judul || '').trim(); return hs.filter(h => h.mid ? h.mid === m.id : j && String(h.sumber || '').startsWith(j)); }
const TIPE_EXTRA = { dasar: '🌱 Dasar', kuis: '🎮 Kuis bareng' };
const CEK = [['baca', '📖', 'Baca'], ['kata', '🔤', 'Kosakata'], ['kalimat', '🧩', 'Kalimat'], ['bicara', '🗣️', 'Bicara'], ['kuis', '🎮', 'Kuis']];
function cekBab(sid, m, hs) {
  const h = hasilMateri(hs, m), b = ((PROG[sid] || {}).b || {})[m.id];
  const kata = kataMateri(m.id), p = prog(sid);
  const ada = { kalimat: soalKalimat('m:' + m.id).length > 0, bicara: kalimatMateri(m).filter(k => k.nama).length >= 2, kata: kata.length > 0, baca: true, kuis: true };
  const c = {
    baca: !!b, kata: h.some(x => !['kalimat', 'bicara', 'kuis'].includes(x.mode)), kalimat: h.some(x => x.mode === 'kalimat'),
    bicara: h.some(x => x.mode === 'bicara'), kuis: h.some(x => x.mode === 'kuis')
  };
  const nil = h.filter(x => typeof x.nilai === 'number');
  return {
    c, ada, n: h.length, baca: b ? b[0] : 0, bacaT: b ? b[1] : 0, terakhir: Math.max(0, ...h.map(x => x.t || 0), b ? b[1] : 0),
    rata: nil.length ? Math.round(nil.reduce((a, x) => a + x.nilai, 0) / nil.length) : null,
    hafal: kata.filter(w => dikuasai(p[w.id])).length, kata: kata.length,
    selesai: CEK.filter(([k]) => ada[k]).every(([k]) => c[k]), jumlahCek: CEK.filter(([k]) => ada[k] && c[k]).length, jumlahAda: CEK.filter(([k]) => ada[k]).length
  };
}
function rincianBabHtml(sid) {
  const mu = muridById(sid), kid = mu ? mu.kelas : KID;
  const hs = HASIL.filter(h => h.sid === sid), mats = materiUntuk(kid);
  if (!mats.length) return '';
  const baris = mats.map(m => ({ m, r: cekBab(sid, m, hs) }));
  const disentuh = baris.filter(x => x.r.terakhir);
  return `<div class="c"><h2>📚 Rincian per bab</h2>
    <div class="mu" style="margin-bottom:6px">${disentuh.length} dari ${mats.length} bab sudah dipelajari · ${baris.filter(x => x.r.selesai).length} bab tuntas (semua latihan ✅)</div>
    <div class="mu" style="margin-bottom:6px">${CEK.map(([, e, n]) => `${e} ${n}`).join(' · ')}</div>
    ${baris.map(({ m, r }) => `<details class="bab"><summary><div class="r" style="align-items:center"><div class="g"><b>${esc(m.judul)}</b>
        <div class="cek">${CEK.map(([k, e, n]) => r.ada[k] ? `<span class="${r.c[k] ? 'ya' : ''}" title="${n}">${e}${r.c[k] ? '✓' : ''}</span>` : '').join('')}</div></div>
        <div class="f0" style="text-align:end"><b style="font-size:18px">${r.rata ?? '–'}</b><div class="mu">${r.jumlahCek}/${r.jumlahAda}</div></div></div></summary>
      <div class="mu" style="padding:4px 0 8px">📖 Dibuka ${r.baca}×${r.bacaT ? ' · terakhir ' + fmtWaktu(r.bacaT) : ''}<br>✏️ Latihan ${r.n}×${r.rata != null ? ' · rata-rata ' + r.rata : ''}<br>🔤 Kosakata hafal ${r.hafal}/${r.kata}
        ${hasilMateri(hs, m).sort((a, b) => b.t - a.t).slice(0, 8).map(h => `<div class="row" style="cursor:default;padding:6px 0"><div class="g">${esc(h.mode === 'kuis' ? '🎮 Kuis bareng' : (TIPE[h.mode] || {}).n || h.mode)}<div class="mu">${fmtWaktu(h.t)}</div></div><b>${h.nilai}</b></div>`).join('')}</div></details>`).join('')}
  </div>`;
}
// Checklist satu bab untuk semua murid (guru)
function viewChecklist(mid) {
  live = () => viewChecklist(mid); ingat();
  const mats = materiTampil(); if (!mats.length) return toast('Belum ada materi');
  const m = mats.find(x => x.id === mid) || mats[0];
  const ms = muridTampil().filter(x => !(m.kelas || []).length || (m.kelas || []).includes(x.kelas));
  const rows = ms.map(x => ({ x, r: cekBab(x.id, m, HASIL.filter(h => h.sid === x.id)) }));
  const ada = rows[0] ? rows[0].r.ada : { baca: true, kata: true, kalimat: true, bicara: true, kuis: true };
  say(`<button class="o sm" id="back">‹ Daftar murid</button><h2 style="margin-top:10px">📋 Checklist latihan</h2>
    <select id="ckM">${mats.map(x => `<option value="${x.id}" ${x.id === m.id ? 'selected' : ''}>${esc(x.judul)}</option>`).join('')}</select>
    <div class="mu" style="margin:6px 0">${rows.filter(r => r.r.selesai).length} dari ${rows.length} murid tuntas · ketuk nama untuk rinciannya</div>
    <div class="c" style="padding:6px 8px;overflow-x:auto"><table class="cklist"><thead><tr><th style="text-align:start">Murid</th>${CEK.filter(([k]) => ada[k]).map(([, e, n]) => `<th title="${n}">${e}<div>${n}</div></th>`).join('')}<th>Nilai</th></tr></thead>
      <tbody>${rows.map(({ x, r }) => `<tr data-id="${x.id}"><td><b>${esc(x.nama)}</b></td>${CEK.filter(([k]) => ada[k]).map(([k]) => `<td>${r.c[k] ? '✅' : '⬜'}</td>`).join('')}<td><b>${r.rata ?? '–'}</b></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Belum ada murid.</td></tr>'}</tbody></table></div>
    <button class="o w100" id="ckWa">📲 Bagikan checklist ke WhatsApp</button>`);
  $('#back').onclick = viewMuridList;
  $('#ckM').onchange = e => viewChecklist(e.target.value);
  $$('table.cklist tr[data-id]').forEach(r => r.onclick = () => viewMuridDetail(r.dataset.id));
  $('#ckWa').onclick = () => {
    const t = `*📋 Checklist latihan: ${m.judul}*\n` + rows.map(({ x, r }) => `${r.selesai ? '✅' : '⏳'} ${x.nama}: ` + CEK.filter(([k]) => ada[k]).map(([k, e]) => e + (r.c[k] ? '✓' : '✗')).join(' ')).join('\n') + `\n\n${CEK.filter(([k]) => ada[k]).map(([, e, n]) => e + ' ' + n).join(' · ')}`;
    bukaWA(t);
  };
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
  say(`<h2>📈 Perkembangan ${esc(m ? m.nama : '')}</h2>${progresHtml(ME.sid)}${rincianBabHtml(ME.sid)}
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
  live = viewMuridList; ingat();
  const ms = muridTampil(), semuaK = !AKTIF && KELAS.length > 1;
  say(`<div class="r" style="margin-bottom:10px"><button id="mTambah">+ Tambah murid</button><button class="o" id="mCek">📋 Checklist per bab</button></div>
    ${(AKTIF ? [AKTIF] : urutKelas().map(k => k.id)).map(ringkasBayarHtml).join('')}
    <div class="c">${ms.map(m => { const R = ringkas(m.id); return `<div class="row" data-id="${m.id}"><div class="g"><b>${esc(m.nama)}</b>${semuaK ? ` <span class="tag">${esc(namaKelas(m.kelas) || 'tanpa kelas')}</span>` : ''}${tagBayar(m) ? '<div style="margin:2px 0">' + tagBayar(m) + '</div>' : ''}<div class="mu">Hadir ${R.persen ?? '–'}${R.persen != null ? '%' : ''} · Latihan ${R.hs.length}× (rata-rata ${R.rata ?? '–'}) · Hafal ${R.hafal} kata${(() => { const mats = materiUntuk(m.kelas); const n = mats.filter(x => cekBab(m.id, x, R.hs).terakhir).length; return mats.length ? ` · Bab ${n}/${mats.length}` : ''; })()}</div></div><span class="mu">›</span></div>`; }).join('') || '<div class="empty">Belum ada murid.</div>'}</div>`);
  $$('#app .row[data-id]').forEach(r => r.onclick = () => viewMuridDetail(r.dataset.id));
  $('#mCek').onclick = () => viewChecklist();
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
  live = () => viewMuridDetail(sid); ingat('murid', sid);
  const m = muridById(sid); if (!m) return viewMuridList();
  say(`<button class="o sm" id="back">‹ Daftar murid</button>
    <h2 style="margin-top:10px">${esc(m.nama)}</h2><div class="mu" style="margin:-4px 0 8px">${esc(namaKelas(m.kelas) || 'Belum ada kelas')}</div>${kartuBayarHtml(m)}${progresHtml(sid)}${rincianBabHtml(sid)}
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
  say(`<div class="c"><h2>Kelas</h2><div class="mu">Setiap kelas punya kode sendiri. Murid hanya melihat materi, kosakata, dan absensi kelasnya.<br><b>⚙️ Atur</b>: ubah nama, kode kelas, dan wajib bayar. <b>📲 Bagikan</b>: kirim link + kode kelas ke grup WhatsApp.</div>
      <div id="kList">${ks.map(k => `<div class="row" style="cursor:default"><div class="g"><b>${esc(k.nama)}</b><div class="mu">${KODE[k.id] ? `Kode: <b>${esc(KODE[k.id])}</b>` : '<b style="color:var(--rd)">⚠️ Belum ada kode kelas</b>'} · ${MURID.filter(m => m.kelas === k.id).length} murid${k.wajibBayar ? ' · 💳 wajib bayar' : ''}</div></div>
        <button class="o sm f0" data-ubah="${k.id}">⚙️ Atur</button><button class="o sm f0" data-wa="${k.id}" aria-label="Bagikan link lewat WhatsApp">📲 Bagikan</button></div>`).join('') || '<div class="empty">Menyiapkan kelas…</div>'}</div>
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
    if (!kode) { toast('Isi kode kelas dulu'); return formKelas(k); }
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
  $('#sJson').onclick = () => unduh(JSON.stringify({ app: 'kelas-bahasa-arab', versi: 2, waktu: new Date().toISOString(), kelas: KELAS, murid: MURID, materi: MATERI, kata: KATA, absen: ABSEN, nilai: NILAI, hasil: HASIL, progres: PROG }, null, 1), `cadangan-kelas-arab-${today()}.json`, 'application/json');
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
