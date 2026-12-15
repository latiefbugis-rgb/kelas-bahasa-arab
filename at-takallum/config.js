/*
  PENGATURAN APLIKASI KELAS AT TAKALLUM – isi sesuai panduan di at-takallum/README.md.
  Isi file ini boleh terlihat publik; yang melindungi data adalah aturan di firestore.rules.
*/

// 1) Salin dari Firebase Console > Project settings > Your apps > firebaseConfig
window.FIREBASE_CONFIG = {
  apiKey: "GANTI",
  authDomain: "GANTI",
  projectId: "GANTI",
  storageBucket: "GANTI",
  messagingSenderId: "GANTI",
  appId: "GANTI"
};

// 2) Email guru utama (huruf kecil). Email yang sama harus ditulis juga di file firestore.rules.
//    Guru lain bisa ditambahkan dari aplikasi: ⚙️ Atur → Guru lain.
window.GURU_EMAILS = ["thahirlatief92@gmail.com"];
