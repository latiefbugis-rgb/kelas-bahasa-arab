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

// Perintah untuk Claude: membaca foto materi lalu menjawab dalam format yang dipahami aplikasi
const PROMPT_FOTO = `Saya guru bahasa Arab. Terlampir foto halaman materi pelajaran (bisa lebih dari satu foto; gabungkan sesuai urutan). Tolong:
1. Tulis ulang seluruh isi materi di foto secara rapi dan lengkap, sesuai urutan aslinya.
2. Kumpulkan semua kosakata (mufradat) bahasa Arab dari materi itu yang perlu dihafal murid.

Balas HANYA dengan satu blok kode JSON, tanpa penjelasan lain, berbentuk:
{"judul":"","materi":"","kosakata":[{"kata":"","jenis":"isim|fiil|harf","lain":"","mashdar":"","amr":"","jarr":"","arti":""}]}

Aturan "judul": judul singkat materi, sesuai judul di foto bila ada.

Aturan "materi":
- Teks Arab ditulis persis seperti di foto dan WAJIB berharakat lengkap (jika di foto tidak berharakat, beri harakat yang benar).
- Tepat di bawah setiap kalimat atau baris Arab, tulis terjemahan bahasa Indonesianya pada baris tersendiri yang diawali "> ".
- Gunakan "# " di awal baris untuk judul bagian, "- " untuk butir daftar, dan baris kosong di antara paragraf. Di dalam JSON, baris baru ditulis sebagai \\n.
- Penjelasan berbahasa Indonesia di foto ditulis apa adanya. Jangan menambahkan isi yang tidak ada di foto, kecuali terjemahan.

Aturan "kosakata":
- Masukkan setiap isim, fi'il, dan harf penting dari materi; jangan memasukkan kata yang sama dua kali, dan jangan memasukkan nama orang atau tempat.
- Semua teks Arab WAJIB berharakat lengkap pada setiap huruf (termasuk harakat akhir/tanwin untuk isim, misalnya كِتَابٌ).
- Jika isim: "kata" = bentuk mufrad (tunggal); "lain" = bentuk jamaknya (jika lebih dari satu pisahkan dengan " / "; jika memang tidak punya jamak, kosongkan). Jika di materi muncul bentuk jamak, tetap isi "kata" dengan mufradnya. "mashdar", "amr" dan "jarr" kosong.
- Jika fi'il: "kata" = fi'il madhi (walaupun di materi muncul dalam bentuk lain), "lain" = fi'il mudhari', "mashdar" = mashdarnya (jika lebih dari satu pisahkan " / "), "amr" = fi'il amr untuk mukhathab tunggal, misalnya اُكْتُبْ (kosongkan jika tidak memiliki bentuk amr).
- Huruf jarr: isi "jarr" HANYA jika di materi fi'il itu dipakai bersama huruf jarr yang mengubah artinya (misalnya رَغِبَ فِيْ); isi dengan huruf jarr itu saja, berharakat, dan "arti" = arti fi'il bersama huruf jarr tersebut. Selain itu kosongkan.
- Jika harf: "kata" = huruf itu berharakat, kolom lain kosong kecuali "arti".
- "arti" = arti bahasa Indonesia yang ringkas sesuai pemakaiannya di materi (boleh beberapa arti dipisah koma).`;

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
let CONF = {}, MURID = [], MATERI = [], KATA = [], ABSEN = [], NILAI = [], HASIL = [], PROG = {};
let curTab = null, live = null, pendingKode = null;
const emailUtama = () => (window.GURU_EMAILS || []).map(e => String(e).toLowerCase());
const muridById = id => MURID.find(m => m.id === id);
const urutMurid = () => [...MURID].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
const urutMateri = () => [...MATERI].sort((a, b) => (a.urut ?? 9999) - (b.urut ?? 9999) || (a.t || 0) - (b.t || 0));
const kataMateri = mid => KATA.filter(w => (w.m || []).includes(mid)).sort(cmpKata);
const prog = sid => (PROG[sid] && PROG[sid].k) || {};
const dikuasai = p => !!p && p[0] >= 2 && p[2] === 1;
function segarkan() { if (live) live(); }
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
  curTab = t.id; live = null; tutupSheet();
  $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === t.id));
  t.f();
}
function judul() {
  const m = ROLE === 'murid' ? muridById(ME.sid) : null;
  $('#sub').textContent = [CONF.kelas || '', ROLE === 'guru' ? 'Guru' : m ? m.nama : ''].filter(Boolean).join(' · ');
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
  fb.db.collection('akses').doc(u.uid).get().then(a => {
    if (!a.exists) return viewGabung();
    if (!a.data().sid) return pilihNama();
    ME.sid = a.data().sid; jalankanMurid();
  }).catch(e => viewGabung(errTeks(e)));
}
async function daftarKode(k) {
  try {
    await fb.db.collection('akses').doc(fb.auth.currentUser.uid).set({ kode: k, sid: '', t: Date.now() });
    pilihNama();
  } catch (e) { viewGabung(e.code && e.code.includes('permission') ? 'Kode kelas salah. Periksa lagi kodenya.' : errTeks(e)); }
}
async function pilihNama() {
  say('<div class="empty">Memuat daftar nama…</div>');
  let list;
  try { list = (await fb.db.collection('murid').get()).docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => a.nama.localeCompare(b.nama, 'id')); }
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
  stopAll(); ROLE = null; ME = {}; live = null;
  MURID = []; MATERI = []; KATA = []; ABSEN = []; NILAI = []; HASIL = []; PROG = {};
  $('#nav').style.display = 'none'; tutupSheet();
  fb.auth.signOut();
}

// ---------- langganan data ----------
function langganan(putus) {
  const db = fb.db, ambil = s => s.docs.map(d => Object.assign({ id: d.id }, d.data()));
  unsub.push(db.collection('config').doc('umum').onSnapshot(d => { CONF = d.exists ? d.data() : {}; judul(); }, () => { }));
  unsub.push(db.collection('murid').onSnapshot(s => { MURID = ambil(s); judul(); segarkan(); }, putus));
  unsub.push(db.collection('materi').onSnapshot(s => { MATERI = ambil(s); segarkan(); }, putus));
  unsub.push(db.collection('kata').onSnapshot(s => { KATA = ambil(s); segarkan(); }, putus));
  unsub.push(db.collection('absen').onSnapshot(s => { ABSEN = ambil(s); segarkan(); }, putus));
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
function jalankanMurid() {
  stopAll();
  const db = fb.db, ambil = s => s.docs.map(d => Object.assign({ id: d.id }, d.data()));
  const putus = e => { stopAll(); $('#nav').style.display = 'none'; viewGabung(e && e.code && e.code.includes('permission') ? 'Kode kelas sudah diganti. Masukkan kode yang baru.' : errTeks(e)); };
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
  const list = urutMateri();
  say(`${ROLE === 'guru' ? `<button class="w100" id="mFoto">📷 Tambah materi dari foto</button>
      <button class="o w100" id="mBaru" style="margin:8px 0 12px">✍️ Tulis materi sendiri</button>` : ''}
    <div class="c">${list.map(m => {
      const n = kataMateri(m.id).length;
      return `<div class="row" data-id="${m.id}"><div class="g"><b dir="auto">${esc(m.judul || 'Tanpa judul')}</b><div class="mu">${n} kosakata${m.urut != null ? ` · Pelajaran ${esc(m.urut)}` : ''}</div></div><span class="mu">›</span></div>`;
    }).join('') || `<div class="empty">${ROLE === 'guru' ? 'Belum ada materi. Ketuk <b>📷 Tambah materi dari foto</b>.' : 'Guru belum menambahkan materi.'}</div>`}</div>`);
  $$('#app .row[data-id]').forEach(r => r.onclick = () => viewMateriDetail(r.dataset.id));
  if (ROLE === 'guru') { $('#mFoto').onclick = () => viewImpor(); $('#mBaru').onclick = () => editMateri(null); }
}
function viewMateriDetail(id) {
  live = () => viewMateriDetail(id);
  const m = MATERI.find(x => x.id === id);
  // Materi baru mungkin belum sampai dari database: tunggu sebentar
  if (!m) { say('<button class="o sm" id="back">‹ Daftar materi</button><div class="empty">Memuat materi…</div>'); $('#back').onclick = () => { live = viewMateri; viewMateri(); }; return; }
  const kata = kataMateri(id);
  say(`<button class="o sm" id="back">‹ Daftar materi</button>
    <h2 dir="auto" style="margin-top:10px">${esc(m.judul || 'Tanpa judul')}</h2>
    ${ROLE === 'guru' ? `<div class="r" style="margin-bottom:10px"><button class="o sm" id="mEdit">✏️ Ubah</button><button class="o sm" id="mTambah">📷 Tambah dari foto</button></div>` : ''}
    <div class="c isi">${renderIsi(m.isi)}</div>
    <div class="c"><h2>Kosakata materi ini (${kata.length})</h2>
      ${kata.length >= 4 ? `<button class="w100" id="mLat" style="margin-bottom:8px">✏️ Latihan kosakata materi ini</button>` : ''}
      <div id="mKata">${daftarKataHtml(kata, ROLE === 'murid' ? ME.sid : null)}</div></div>`);
  $('#back').onclick = () => { live = viewMateri; viewMateri(); };
  pasangKlikKata('#mKata');
  if ($('#mLat')) $('#mLat').onclick = () => { if (ROLE === 'murid') { curTab = 'latihan'; $$('#navIn button').forEach(b => b.classList.toggle('on', b.dataset.t === 'latihan')); } viewLatihanAwal({ sumber: 'm:' + id }); };
  if (ROLE === 'guru') { $('#mEdit').onclick = () => editMateri(m); $('#mTambah').onclick = () => viewImpor(id); }
}
function editMateri(m) {
  live = null;
  say(`<h2>${m ? 'Ubah materi' : 'Materi baru'}</h2>
    <label>Judul</label><input id="eJudul" dir="auto" value="${esc(m ? m.judul : '')}">
    <label>Nomor pelajaran (untuk urutan, boleh kosong)</label><input id="eUrut" type="number" inputmode="numeric" value="${esc(m && m.urut != null ? m.urut : '')}">
    <label>Isi materi</label><textarea id="eIsi" dir="auto" style="min-height:260px">${esc(m ? m.isi : '')}</textarea>
    <div class="mu">Tanda: <b># </b>judul bagian · <b>- </b>butir daftar · <b>&gt; </b>terjemahan · <b>**tebal**</b></div>
    <button class="o w100" id="ePrev" style="margin-top:8px">👁️ Lihat tampilan</button>
    <div id="ePrevBox"></div>
    <button class="w100" id="eSimpan" style="margin-top:10px">Simpan</button>
    ${m ? '<button class="d w100" id="eHapus" style="margin-top:8px">Hapus materi</button>' : ''}
    <button class="o w100" id="eBatal" style="margin-top:8px">Batal</button>`);
  $('#ePrev').onclick = () => $('#ePrevBox').innerHTML = `<div class="c isi" style="margin-top:8px">${renderIsi($('#eIsi').value)}</div>`;
  $('#eBatal').onclick = () => m ? viewMateriDetail(m.id) : viewMateri();
  $('#eSimpan').onclick = async () => {
    const judulM = $('#eJudul').value.trim(), u = $('#eUrut').value.trim();
    if (!judulM) return toast('Isi judul');
    const data = { judul: judulM, isi: $('#eIsi').value, urut: u === '' ? null : Number(u), tu: Date.now() };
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
    IMPOR = { judul: String(j.judul || '').trim(), isi: String(j.materi || '').trim(), kata, mid: midTujuan || '' };
    viewImporCek();
  };
}
function viewImporCek() {
  const I = IMPOR, baru = I.kata.filter(w => !w.ada).length;
  say(`<button class="o sm" id="back">‹ Kembali</button>
    <h2 style="margin-top:10px">Periksa sebelum disimpan</h2>
    <div class="c">
      <label>Simpan ke</label><select id="pTuju"><option value="">Materi baru</option>${urutMateri().map(m => `<option value="${m.id}" ${m.id === I.mid ? 'selected' : ''}>Tambahkan ke: ${esc(m.judul)}</option>`).join('')}</select>
      <div id="pJudulBox"><label>Judul materi</label><input id="pJudul" dir="auto" value="${esc(I.judul)}"></div>
      <label>Isi materi <span class="mu">(bisa diubah)</span></label>
      <textarea id="pIsi" dir="auto" style="min-height:160px">${esc(I.isi)}</textarea>
      <details style="margin-top:6px"><summary>👁️ Lihat tampilan materi</summary><div class="prev isi" id="pPrev">${renderIsi(I.isi)}</div></details>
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
        await db.collection('materi').doc(tujuan).update({ isi: [m && m.isi, I.isi].filter(Boolean).join('\n\n'), tu: now });
      } else {
        const r = await db.collection('materi').add({ judul: $('#pJudul').value.trim(), isi: I.isi, urut: MATERI.length + 1, t: now, tu: now });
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
function pasangKlikKata(sel) { $$(sel + ' .kr').forEach(r => r.onclick = () => detailKata(r.dataset.id)); }
function viewKamus() {
  live = viewKamus;
  const semua = [...KATA].sort(cmpKata);
  const q = kamusQ.trim(), nq = norm(q), lq = q.toLowerCase();
  const list = semua.filter(w => (!kamusM || (w.m || []).includes(kamusM)) && (!q || (nq && norm(w.kata + (w.lain || '') + (w.mashdar || '') + (w.amr || '')).includes(nq)) || String(w.arti).toLowerCase().includes(lq)));
  const grup = {}; list.forEach(w => (grup[hurufAwal(w)] = grup[hurufAwal(w)] || []).push(w));
  const huruf = Object.keys(grup);
  const sid = ROLE === 'murid' ? ME.sid : null, p = sid ? prog(sid) : null;
  const hafal = p ? semua.filter(w => dikuasai(p[w.id])).length : 0;
  say(`<div class="r" style="margin-bottom:8px"><input id="kQ" type="search" placeholder="Cari kata atau arti…" value="${esc(kamusQ)}" aria-label="Cari"></div>
    <select id="kM" style="margin-bottom:8px"><option value="">Semua materi</option>${urutMateri().map(m => `<option value="${m.id}" ${m.id === kamusM ? 'selected' : ''}>${esc(m.judul)}</option>`).join('')}</select>
    <div class="mu">${semua.length} kosakata, urut huruf hijaiyyah${p ? ` · ${hafal} sudah hafal <span class="dot ok" style="display:inline-block"></span>` : ''}</div>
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
    $('#kWord').onclick = () => unduhWord(list);
  }
}
function detailKata(id) {
  const w = KATA.find(x => x.id === id); if (!w) return;
  const baris = (l, v, ar) => v ? `<tr><td>${l}</td><td class="${ar ? 'ar' : ''}">${esc(v)}</td></tr>` : '';
  const mat = (w.m || []).map(mid => MATERI.find(m => m.id === mid)).filter(Boolean);
  const s = ROLE === 'murid' ? prog(ME.sid)[w.id] : null;
  bukaSheet(`<div style="text-align:center"><div class="ar" style="font-size:42px;line-height:1.7">${esc(tampilKata(w))}</div><span class="tag ${w.jenis}">${JENIS[w.jenis]}</span></div>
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
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${pLat('Daftar Kosa Kata Bahasa Arab', { b: 1, c: 1, s: 32 })}${pLat(`${CONF.kelas ? CONF.kelas + ' · ' : ''}${list.length} kosa kata, diurutkan menurut huruf hijaiyyah`, { c: 1, s: 20 })}<w:tbl><w:tblPr><w:tblW w:w="15800" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${b}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${W.map(x => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${head}${rows}</w:tbl><w:p/><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:right="520" w:bottom="720" w:left="520" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`;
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
};
let LAT = { sumber: 'semua', tipe: 'campur', n: 10 };
let Q = null;
function kumpulanKata(sumber) {
  if (sumber.startsWith('m:')) return kataMateri(sumber.slice(2));
  if (sumber.startsWith('ids:')) { const s = new Set(sumber.slice(4).split(',')); return KATA.filter(w => s.has(w.id)); }
  if (sumber === 'belum' && ROLE === 'murid') { const p = prog(ME.sid); return KATA.filter(w => !dikuasai(p[w.id])); }
  return [...KATA];
}
function namaSumber(sumber) {
  if (sumber.startsWith('m:')) { const m = MATERI.find(x => x.id === sumber.slice(2)); return m ? m.judul : 'Materi'; }
  if (sumber.startsWith('ids:')) return 'Ulang kata yang salah';
  return sumber === 'belum' ? 'Kata yang belum hafal' : 'Semua kosakata';
}
function viewLatihanAwal(o) {
  live = null; Q = null;
  if (o) Object.assign(LAT, o);
  const pool = kumpulanKata(LAT.sumber);
  const tipeOk = Object.keys(TIPE).filter(t => !TIPE[t].ok || pool.filter(TIPE[t].ok).length >= 4 && KATA.filter(TIPE[t].ok).length >= 4);
  if (!tipeOk.includes(LAT.tipe)) LAT.tipe = 'campur';
  const sumberOpts = [['semua', 'Semua kosakata'], ...(ROLE === 'murid' ? [['belum', 'Kata yang belum hafal']] : []), ...urutMateri().map(m => ['m:' + m.id, m.judul])];
  if (LAT.sumber.startsWith('ids:')) sumberOpts.unshift([LAT.sumber, 'Ulang kata yang salah']);
  say(`<h2>✏️ Latihan</h2>
    ${ROLE === 'guru' ? '<div class="mu" style="margin-bottom:8px">Mode coba: hasil latihan guru tidak disimpan.</div>' : ''}
    <div class="c">
      <label>Kosakata dari</label><select id="lSum">${sumberOpts.map(([v, n]) => `<option value="${esc(v)}" ${v === LAT.sumber ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <div class="mu" style="margin-top:4px">${pool.length} kata</div>
      <label>Jenis latihan</label>
      <div class="chips" id="lTipe">${tipeOk.map(t => `<button data-t="${t}" class="${t === LAT.tipe ? 'on' : ''}">${TIPE[t].n}</button>`).join('')}</div>
      <div class="mu" style="margin-top:4px" id="lDesk">${esc(TIPE[LAT.tipe].d)}</div>
      <label>Jumlah soal</label>
      <div class="chips" id="lN">${[5, 10, 20, 30].map(n => `<button data-n="${n}" class="${n === LAT.n ? 'on' : ''}">${n}</button>`).join('')}</div>
      <button class="w100" id="lMulai" style="margin-top:14px" ${pool.length < (LAT.tipe === 'kartu' ? 1 : 4) || KATA.length < 4 ? 'disabled' : ''}>Mulai latihan</button>
      ${KATA.length < 4 ? '<div class="mu" style="margin-top:6px">Latihan bisa dimulai setelah ada minimal 4 kosakata di kamus.</div>' : pool.length < 4 ? '<div class="mu" style="margin-top:6px">Kosakata di pilihan ini kurang dari 4.</div>' : ''}
    </div>
    ${ROLE === 'murid' ? riwayatLatihanHtml(HASIL.filter(h => h.sid === ME.sid), 5) : ''}`);
  $('#lSum').onchange = e => viewLatihanAwal({ sumber: e.target.value });
  $$('#lTipe button').forEach(b => b.onclick = () => viewLatihanAwal({ tipe: b.dataset.t }));
  $$('#lN button').forEach(b => b.onclick = () => viewLatihanAwal({ n: +b.dataset.n }));
  $('#lMulai').onclick = mulaiLatihan;
}
function riwayatLatihanHtml(list, maks) {
  list = [...list].sort((a, b) => b.t - a.t).slice(0, maks);
  if (!list.length) return '';
  return `<div class="c"><h2>Latihan terakhir</h2>${list.map(h => `<div class="row" style="cursor:default"><div class="g"><b>${esc(h.sumber || '')}</b><div class="mu">${esc((TIPE[h.mode] || {}).n || h.mode)} · ${fmtWaktu(h.t)}</div></div><b style="font-size:18px">${h.nilai}</b><span class="mu">${h.benar}/${h.total}</span></div>`).join('')}</div>`;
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
  return `<div class="c" style="margin-top:10px;text-align:center"><span class="ar" style="font-size:28px">${esc(tampilKata(w))}</span><div class="mu">${bag.join(' · ')}</div></div>`;
}
function tampilSoal() {
  live = null;
  const s = Q.soal[Q.i], n = Q.soal.length;
  const atas = `<div class="r" style="align-items:center;margin-bottom:8px"><div class="bar"><i style="width:${Q.i / n * 100}%"></i></div><span class="f0 mu">${Q.i + 1}/${n}</span><button class="o sm f0" id="qStop">Berhenti</button></div>`;
  if (s.tipe === 'kartu') {
    say(`${atas}<div class="kartu" id="qKartu"><div class="ar" style="font-size:46px;line-height:1.8">${esc(tampilKata(s.w))}</div><span class="tag ${s.w.jenis}">${JENIS[s.w.jenis]}</span>
      <div id="qBalik" style="margin-top:14px"><button class="o" id="qLihat">👀 Lihat arti</button></div></div>
      <div id="qNilai"></div>`);
    $('#qLihat').onclick = () => {
      const w = s.w;
      $('#qBalik').innerHTML = `<div style="font-size:22px;font-weight:700">${esc(w.arti)}</div>${[w.lain && `${lainLabel(w)}: <span class="ar" style="font-size:22px">${esc(w.lain)}</span>`, w.mashdar && `Mashdar: <span class="ar" style="font-size:22px">${esc(w.mashdar)}</span>`, w.amr && `Amr: <span class="ar" style="font-size:22px">${esc(w.amr)}</span>`].filter(Boolean).map(x => `<div class="mu">${x}</div>`).join('')}`;
      $('#qNilai').innerHTML = `<div class="r" style="margin-top:12px"><button class="o" id="qBelum" style="border-color:var(--rd);color:var(--rd)">🔁 Belum hafal</button><button id="qHafal" style="background:var(--ok);color:#fff">✅ Sudah hafal</button></div>`;
      $('#qBelum').onclick = () => jawabSoal(false); $('#qHafal').onclick = () => jawabSoal(true);
    };
  } else {
    say(`${atas}<div class="soal"><div class="mu">${esc(s.tanya)}</div><div class="${s.qAr ? 'q ar' : 'ql'}">${esc(s.q)}</div></div>
      <div class="opsi" id="qOpsi">${s.opsi.map((o, i) => `<button data-i="${i}" class="${s.oAr ? 'ar' : ''}">${esc(o)}</button>`).join('')}</div><div id="qInfo"></div>`);
    $$('#qOpsi button').forEach(b => b.onclick = () => {
      const pilih = s.opsi[+b.dataset.i], benar = pilih === s.jawab;
      $$('#qOpsi button').forEach(x => { x.disabled = true; x.style.opacity = 1; if (s.opsi[+x.dataset.i] === s.jawab) x.classList.add('benar'); });
      if (!benar) b.classList.add('salah');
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
  const pesan = nilai === 100 ? 'Mumtaz! Sempurna 🌟' : nilai >= 80 ? 'Jayyid jiddan! 👏' : nilai >= 60 ? 'Jayyid, terus berlatih 💪' : 'Ayo ulangi lagi, pasti bisa 🤲';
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
//                              ABSENSI
// =================================================================
const ABS = { H: 'Hadir', I: 'Izin', S: 'Sakit', A: 'Alpa' };
let absenTgl = today(), absenDraft = null;
function viewAbsen() {
  live = null;
  const doc = ABSEN.find(a => a.id === absenTgl);
  if (!absenDraft || absenDraft.tgl !== absenTgl) absenDraft = { tgl: absenTgl, h: Object.assign({}, doc ? doc.h : {}), catatan: doc ? doc.catatan || '' : '' };
  const D = absenDraft, ms = urutMurid();
  const hitung = s => Object.values(D.h).filter(v => v === s).length;
  const riw = [...ABSEN].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 30);
  say(`<div class="c"><label style="margin-top:0">Tanggal</label><input type="date" id="aTgl" value="${absenTgl}">
      <div class="mu" style="margin-top:4px">${fmtTgl(absenTgl)} ${doc ? '· sudah tersimpan' : '· belum diisi'}</div>
      <div class="r" style="margin-top:8px"><button class="o sm" id="aSemua">✓ Semua hadir</button></div></div>
    <div class="c">${ms.map(m => `<div style="padding:8px 0;border-top:1px solid var(--bd)"><div style="margin-bottom:4px"><b>${esc(m.nama)}</b></div><div class="seg" data-sid="${m.id}">${Object.keys(ABS).map(k => `<button data-k="${k}" class="${k} ${D.h[m.id] === k ? 'on' : ''}">${ABS[k]}</button>`).join('')}</div></div>`).join('') || '<div class="empty">Belum ada murid. Tambahkan di menu 👥 Murid.</div>'}
      <label>Catatan pertemuan (materi yang dipelajari, dll.)</label><input id="aCat" value="${esc(D.catatan)}">
      <div class="mu" style="margin-top:8px" id="aHit">Hadir ${hitung('H')} · Izin ${hitung('I')} · Sakit ${hitung('S')} · Alpa ${hitung('A')} · Belum ${ms.length - Object.keys(D.h).filter(k => muridById(k)).length}</div>
      <button class="w100" id="aSimpan" style="margin-top:10px">💾 Simpan absensi</button>
      ${doc ? '<button class="o w100" id="aHapus" style="margin-top:8px">Hapus absensi tanggal ini</button>' : ''}</div>
    <div class="c"><h2>Riwayat absensi</h2>${riw.map(a => { const v = Object.values(a.h || {}); return `<div class="row" data-t="${a.id}"><div class="g"><b>${fmtTgl(a.id)}</b><div class="mu">Hadir ${v.filter(x => x === 'H').length} · Izin ${v.filter(x => x === 'I').length} · Sakit ${v.filter(x => x === 'S').length} · Alpa ${v.filter(x => x === 'A').length}${a.catatan ? ' · ' + esc(a.catatan) : ''}</div></div><span class="mu">›</span></div>`; }).join('') || '<div class="empty">Belum ada.</div>'}</div>`);
  $('#aTgl').onchange = e => { absenTgl = e.target.value || today(); absenDraft = null; viewAbsen(); };
  $('#aSemua').onclick = () => { ms.forEach(m => D.h[m.id] = 'H'); viewAbsen(); };
  $('#aCat').oninput = e => D.catatan = e.target.value;
  $$('.seg[data-sid] button').forEach(b => b.onclick = () => { const sid = b.parentElement.dataset.sid; D.h[sid] = b.dataset.k; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('#aHit').textContent = `Hadir ${hitung('H')} · Izin ${hitung('I')} · Sakit ${hitung('S')} · Alpa ${hitung('A')} · Belum ${ms.length - Object.keys(D.h).filter(k => muridById(k)).length}`; });
  $$('#app .row[data-t]').forEach(r => r.onclick = () => { absenTgl = r.dataset.t; absenDraft = null; viewAbsen(); });
  $('#aSimpan').onclick = async () => {
    try { await fb.db.collection('absen').doc(absenTgl).set({ h: D.h, catatan: D.catatan.trim(), t: Date.now() }); toast('Absensi tersimpan'); setTimeout(viewAbsen, 300); } catch (e) { toast(errTeks(e)); }
  };
  if ($('#aHapus')) $('#aHapus').onclick = async () => {
    if (!confirm(`Hapus absensi ${fmtTgl(absenTgl)}?`)) return;
    try { await fb.db.collection('absen').doc(absenTgl).delete(); absenDraft = null; toast('Dihapus'); setTimeout(viewAbsen, 300); } catch (e) { toast(errTeks(e)); }
  };
}

// =================================================================
//                       PERKEMBANGAN BELAJAR
// =================================================================
function ringkas(sid) {
  const abs = ABSEN.filter(a => a.h && a.h[sid]), hadir = abs.filter(a => a.h[sid] === 'H').length;
  const hs = HASIL.filter(h => h.sid === sid).sort((a, b) => a.t - b.t);
  const p = prog(sid), hafal = KATA.filter(w => dikuasai(p[w.id])).length;
  const rata = hs.length ? Math.round(hs.reduce((s, h) => s + h.nilai, 0) / hs.length) : null;
  return { abs, hadir, persen: abs.length ? Math.round(hadir / abs.length * 100) : null, hs, rata, hafal, p };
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
      <div><b>${R.hafal}<small style="font-size:13px;color:var(--mu)">/${KATA.length}</small></b><span>Kata sudah hafal</span></div>
      <div><b>${R.hs.length}</b><span>Kali latihan</span></div></div>
    <div class="bar" style="margin:6px 0 2px"><i style="width:${KATA.length ? R.hafal / KATA.length * 100 : 0}%;background:var(--ok)"></i></div>
    <div class="mu">Hafalan kosakata: kata dianggap hafal setelah dijawab benar minimal 2 kali dan jawaban terakhirnya benar.</div>
    <div class="c" style="margin-top:12px"><h2>Nilai latihan</h2>${grafikHtml(R.hs)}</div>
    <div class="c"><h2>Nilai dari guru</h2><div id="ngList">${ng.map(n => `<div class="row" data-n="${n.id}"><div class="g"><b>${esc(n.judul)}</b><div class="mu">${fmtTgl(n.tgl)}${n.catatan ? ' · ' + esc(n.catatan) : ''}</div></div><b style="font-size:20px">${esc(n.skor)}</b></div>`).join('') || '<div class="empty">Belum ada nilai.</div>'}</div>${ROLE === 'guru' ? '<button class="o w100" id="ngTambah" style="margin-top:6px">+ Tambah nilai</button>' : ''}</div>
    ${lemah.length ? `<div class="c"><h2>Kata yang sering salah</h2><div id="pLemah">${daftarKataHtml(lemah, null)}</div></div>` : ''}
    <div class="c"><h2>Kehadiran</h2>
      <div class="mu">Hadir ${R.hadir} · Izin ${R.abs.filter(a => a.h[sid] === 'I').length} · Sakit ${R.abs.filter(a => a.h[sid] === 'S').length} · Alpa ${R.abs.filter(a => a.h[sid] === 'A').length} (dari ${R.abs.length} pertemuan)</div>
      ${[...R.abs].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 10).map(a => `<div class="row" style="cursor:default"><div class="g">${fmtTgl(a.id)}</div><span class="tag ${a.h[sid] === 'H' ? 'ok' : a.h[sid] === 'A' ? 'no' : ''}">${ABS[a.h[sid]]}</span></div>`).join('')}</div>
    ${riwayatLatihanHtml(R.hs, 10)}`;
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
  $$('#ngList .row[data-n]').forEach(r => r.onclick = () => form(NILAI.find(x => x.id === r.dataset.n)));
}
function viewProgresSaya() {
  live = viewProgresSaya;
  const m = muridById(ME.sid);
  say(`<h2>📈 Perkembangan ${esc(m ? m.nama : '')}</h2>${progresHtml(ME.sid)}
    <div class="c"><h2>Akun</h2><div class="mu">Masuk sebagai <b>${esc(m ? m.nama : '')}</b>${CONF.kelas ? ' · ' + esc(CONF.kelas) : ''}.</div>
      <button class="o w100" id="ganti" style="margin-top:8px">Bukan saya – ganti nama</button>
      <button class="o w100" id="out" style="margin-top:8px">Keluar</button></div>`);
  pasangProgres(ME.sid);
  $('#ganti').onclick = () => { stopAll(); live = null; $('#nav').style.display = 'none'; pilihNama(); };
  $('#out').onclick = () => { if (confirm('Keluar? Untuk masuk lagi perlu kode kelas.')) keluar(); };
}

// ---------- daftar murid (guru) ----------
function viewMuridList() {
  live = viewMuridList;
  const ms = urutMurid();
  say(`<div class="r" style="margin-bottom:10px"><button id="mTambah">+ Tambah murid</button></div>
    <div class="c">${ms.map(m => { const R = ringkas(m.id); return `<div class="row" data-id="${m.id}"><div class="g"><b>${esc(m.nama)}</b><div class="mu">Hadir ${R.persen ?? '–'}${R.persen != null ? '%' : ''} · Latihan ${R.hs.length}× (rata-rata ${R.rata ?? '–'}) · Hafal ${R.hafal} kata</div></div><span class="mu">›</span></div>`; }).join('') || '<div class="empty">Belum ada murid.</div>'}</div>`);
  $$('#app .row[data-id]').forEach(r => r.onclick = () => viewMuridDetail(r.dataset.id));
  $('#mTambah').onclick = () => {
    bukaSheet(`<h2>Tambah murid</h2><label>Nama murid (satu nama per baris)</label><textarea id="tNama" style="min-height:160px" placeholder="Ahmad\nFatimah\nZaid"></textarea>
      <button class="w100" id="tOk" style="margin-top:10px">Tambahkan</button><button class="o w100" id="tX" style="margin-top:8px">Batal</button>`);
    $('#tX').onclick = tutupSheet;
    $('#tOk').onclick = async () => {
      const ada = new Set(MURID.map(m => m.nama.toLowerCase()));
      const nama = [...new Set($('#tNama').value.split('\n').map(s => s.trim()).filter(Boolean))].filter(n => !ada.has(n.toLowerCase()));
      if (!nama.length) return toast('Tidak ada nama baru');
      try { const b = fb.db.batch(); nama.forEach(n => b.set(fb.db.collection('murid').doc(), { nama: n, t: Date.now() })); await b.commit(); tutupSheet(); toast(`${nama.length} murid ditambahkan`); } catch (e) { toast(errTeks(e)); }
    };
  };
}
function viewMuridDetail(sid) {
  live = () => viewMuridDetail(sid);
  const m = muridById(sid); if (!m) return viewMuridList();
  say(`<button class="o sm" id="back">‹ Daftar murid</button>
    <h2 style="margin-top:10px">${esc(m.nama)}</h2>${progresHtml(sid)}
    <div class="r"><button class="o" id="mUbah">Ubah nama</button><button class="d" id="mHapus">Hapus murid</button></div>`);
  $('#back').onclick = viewMuridList;
  pasangProgres(sid);
  $('#mUbah').onclick = async () => { const n = prompt('Nama murid', m.nama); if (!n || !n.trim()) return; try { await fb.db.collection('murid').doc(sid).update({ nama: n.trim() }); } catch (e) { toast(errTeks(e)); } };
  $('#mHapus').onclick = async () => {
    if (!confirm(`Hapus ${m.nama} dari daftar murid? Riwayat latihan dan nilainya juga dihapus.`)) return;
    try {
      const db = fb.db, refs = [db.collection('murid').doc(sid), db.collection('progres').doc(sid), ...HASIL.filter(h => h.sid === sid).map(h => db.collection('hasil').doc(h.id)), ...NILAI.filter(n => n.sid === sid).map(n => db.collection('nilai').doc(n.id))];
      for (let i = 0; i < refs.length; i += 400) { const b = db.batch(); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); }
      toast('Murid dihapus'); viewMuridList();
    } catch (e) { toast(errTeks(e)); }
  };
}

// =================================================================
//                              ATUR (GURU)
// =================================================================
async function viewAtur() {
  live = null;
  let kode = '', guruLain = [];
  try { const d = await fb.db.collection('config').doc('rahasia').get(); kode = d.exists ? d.data().kode || '' : ''; } catch (e) { }
  if (ME.admin) try { const d = await fb.db.collection('config').doc('guru').get(); guruLain = d.exists ? d.data().emails || [] : []; } catch (e) { }
  if (curTab !== 'atur') return;
  const link = location.origin + location.pathname;
  say(`<div class="c"><h2>Kelas</h2>
      <label>Nama kelas</label><div class="r"><input id="sKelas" value="${esc(CONF.kelas || '')}" placeholder="misal: Bahasa Arab Pemula"><button class="f0" id="sKelasOk">Simpan</button></div>
      <label>Kode kelas (untuk murid masuk)</label><div class="r"><input id="sKode" value="${esc(kode)}" autocapitalize="none" placeholder="misal: arab2026"><button class="f0" id="sKodeOk">Simpan</button></div>
      <div class="mu" style="margin-top:4px">Jika kode diganti, semua murid harus memasukkan kode baru.</div>
      <button class="o w100" id="sWa" style="margin-top:10px" ${kode ? '' : 'disabled'}>📲 Kirim undangan ke grup WhatsApp</button></div>
    ${ME.admin ? `<div class="c"><h2>Guru lain</h2><div class="mu">Guru lain bisa mengisi materi, absensi, dan nilai. Mereka masuk lewat <b>Saya guru</b> dengan email ini.</div>
      <div id="gList">${guruLain.map(e => `<div class="row" style="cursor:default"><div class="g">${esc(e)}</div><button class="o sm" data-e="${esc(e)}">Hapus</button></div>`).join('') || '<div class="empty">Belum ada.</div>'}</div>
      <div class="r"><input id="gEm" type="email" autocapitalize="none" placeholder="email guru"><button class="f0" id="gAdd">+ Tambah</button></div></div>` : ''}
    <div class="c"><h2>Coba latihan</h2><div class="mu">Lihat latihan seperti yang dilihat murid.</div><button class="o w100" id="sLat" style="margin-top:8px">✏️ Buka latihan (mode coba)</button></div>
    <div class="c"><h2>Unduh</h2>
      <button class="o w100" id="sWord">⬇️ Kamus kosakata (Word)</button>
      <button class="o w100" id="sRekap" style="margin-top:8px">⬇️ Rekap perkembangan murid (Excel/CSV)</button>
      <button class="o w100" id="sJson" style="margin-top:8px">⬇️ Cadangan semua data (JSON)</button></div>
    <div class="c"><div class="mu">Masuk sebagai ${esc(ME.email)}${ME.admin ? ' (guru utama)' : ''}</div><button class="o w100" id="sOut" style="margin-top:8px">Keluar</button></div>`);
  $('#sKelasOk').onclick = async () => { try { await fb.db.collection('config').doc('umum').set({ kelas: $('#sKelas').value.trim() }, { merge: true }); toast('Tersimpan'); } catch (e) { toast(errTeks(e)); } };
  $('#sKodeOk').onclick = async () => {
    const k = $('#sKode').value.trim(); if (k.length < 4) return toast('Kode minimal 4 karakter');
    if (kode && k !== kode && !confirm('Ganti kode kelas? Semua murid harus memasukkan kode baru.')) return;
    try { await fb.db.collection('config').doc('rahasia').set({ kode: k }); toast('Kode kelas tersimpan'); viewAtur(); } catch (e) { toast(errTeks(e)); }
  };
  $('#sWa').onclick = () => {
    const t = `Assalamu'alaikum. Silakan buka aplikasi ${CONF.kelas || 'Kelas Bahasa Arab'} untuk membaca materi, menghafal kosakata, dan latihan:\n${link}\n\nPilih *Saya murid*, masukkan kode kelas: *${kode}*, lalu pilih nama masing-masing.\n\nAgar mudah dibuka, pasang ke layar utama HP: menu browser (⋮) → *Tambahkan ke layar utama*.`;
    window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  };
  if (ME.admin) {
    const simpanGuru = async list => { try { await fb.db.collection('config').doc('guru').set({ emails: list }); toast('Tersimpan'); viewAtur(); } catch (e) { toast(errTeks(e)); } };
    $('#gAdd').onclick = () => { const e = $('#gEm').value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(e)) return toast('Email tidak valid'); if (guruLain.includes(e)) return toast('Sudah ada'); simpanGuru([...guruLain, e]); };
    $$('#gList button[data-e]').forEach(b => b.onclick = () => { if (confirm(`Hapus ${b.dataset.e}?`)) simpanGuru(guruLain.filter(x => x !== b.dataset.e)); });
  }
  $('#sLat').onclick = () => viewLatihanAwal();
  $('#sWord').onclick = () => unduhWord([...KATA].sort(cmpKata));
  $('#sRekap').onclick = () => {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const judulN = [...new Set(NILAI.map(n => n.judul))];
    const head = ['Nama', 'Kehadiran %', 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Kali latihan', 'Rata-rata latihan', 'Kata hafal', 'Total kata', ...judulN];
    const rows = urutMurid().map(m => {
      const R = ringkas(m.id), c = s => R.abs.filter(a => a.h[m.id] === s).length;
      return [m.nama, R.persen ?? '', R.hadir, c('I'), c('S'), c('A'), R.hs.length, R.rata ?? '', R.hafal, KATA.length, ...judulN.map(j => { const n = NILAI.filter(x => x.sid === m.id && x.judul === j).sort((a, b) => b.tgl.localeCompare(a.tgl))[0]; return n ? n.skor : ''; })];
    });
    unduh('﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\r\n'), `rekap-kelas-${today()}.csv`, 'text/csv');
  };
  $('#sJson').onclick = () => unduh(JSON.stringify({ app: 'kelas-bahasa-arab', versi: 1, waktu: new Date().toISOString(), config: CONF, murid: MURID, materi: MATERI, kata: KATA, absen: ABSEN, nilai: NILAI, hasil: HASIL, progres: PROG }, null, 1), `cadangan-kelas-arab-${today()}.json`, 'application/json');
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
