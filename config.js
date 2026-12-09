/*
  PENGATURAN APLIKASI – isi sesuai panduan di README.md (bagian "Pengaturan awal").
  Isi file ini boleh terlihat publik; yang melindungi data adalah aturan di firestore.rules.
*/

// 1) Salin dari Firebase Console > Project settings > Your apps > firebaseConfig
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyBbtrspBALhq5U2BUUgKnz9aieRci3lCRg",
  authDomain: "kelas-bahasa-arab.firebaseapp.com",
  projectId: "kelas-bahasa-arab",
  storageBucket: "kelas-bahasa-arab.firebasestorage.app",
  messagingSenderId: "458813152200",
  appId: "1:458813152200:web:14701ccf09eb9c284cbefd"
};

// 2) Email guru utama (huruf kecil). Email yang sama harus ditulis juga di file firestore.rules.
//    Guru lain bisa ditambahkan dari aplikasi: ⚙️ Atur → Guru lain.
window.GURU_EMAILS = ["thahirlatief92@gmail.com"];
