# Panduan Instalasi KoreksiPG v1.1.1

KoreksiPG terdiri dari dua bagian:

| Bagian | Isi | Dipasang di |
|---|---|---|
| **Backend** | 6 berkas: `appsscript.json`, `Kode.gs`, `Guru.gs`, `Admin.gs`, `Migrasi.gs`, `Setup.gs` | Google Apps Script (akun Google pemilik aplikasi) |
| **Frontend** | Isi `koreksipg-frontend-v1.1.1.zip` (`index.html`, `css/`, `js/`, `icons/`, `manifest.json`, `sw.js`) | GitHub Pages |

Waktu pengerjaan: ±45–60 menit. Kerjakan di laptop.

---

## A. Backend (Google Apps Script)

1. Masuk ke Google dengan **akun yang akan menjadi pemilik aplikasi**. Spreadsheet, folder Drive, dan foto lembar jawaban akan tersimpan di akun ini.
2. Buka <https://script.google.com/home/projects/create>. Ganti judul proyek menjadi **KoreksiPG Backend**.
3. **⚙ Setelan proyek** → centang **Tampilkan file manifes "appsscript.json" di editor**.
4. Tempel berkas:
   - `appsscript.json` sudah ada. Ganti seluruh isinya dengan isi berkas `appsscript.json`.
   - `Kode.gs` sudah ada. Ganti seluruh isinya dengan isi berkas `Kode.gs`.
   - Untuk `Guru.gs`, `Admin.gs`, `Migrasi.gs`, `Setup.gs`: klik **+** → **Skrip** → ketik nama tanpa `.gs` → tempel isinya.
   - Tekan **Ctrl+S** setelah setiap berkas.
5. Buka `Setup.gs`, pilih fungsi **setupAppEnvironment**, lalu klik **▷ Jalankan**. Izinkan akses: **Tinjau izin** → pilih akun → **Lanjutan** → **Buka KoreksiPG Backend (tidak aman)** → **Izinkan**. Peringatan ini wajar karena aplikasinya buatan Anda sendiri.
6. Di **Log eksekusi**, catat baris **Kata sandi admin**. Sandi ini **hanya tampil sekali**. Bila hilang, jalankan `resetSandiAdmin`.
7. **Deploy** → **Deployment baru** → jenis **Aplikasi web**:
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
   - Klik **Deploy**, lalu salin **URL Aplikasi web** (berakhiran `/exec`).
8. Tes: buka `URL/exec?ping` di browser. Hasilnya harus diawali `{"ok":true`.
9. (Opsional, disarankan) Jalankan fungsi `pasangPemicu` sekali. Fungsi ini menghangatkan cache tiap 10 menit agar aplikasi terasa lebih cepat.

> Setup otomatis membuat folder **📁 KoreksiPG** di Drive (berisi Lembar Jawaban, Bukti Donasi, QRIS, Cadangan, Format Lembar Jawaban) dan spreadsheet **🗃️ Database — KoreksiPG**. `setupAppEnvironment` aman dijalankan ulang; data dan sandi yang sudah ada tidak ditimpa.

## B. Frontend (GitHub Pages)

1. Ekstrak `koreksipg-frontend-v1.1.1.zip`. Folder hasil ekstrak yang berisi `index.html`, `css`, `js`, dan `icons` **adalah folder yang di-`git init`**. Jangan masuk lebih dalam, jangan naik satu level.
2. Buka `js/config.js` dengan Notepad. Ganti `GANTI_DENGAN_ID_DEPLOYMENT` sehingga `GAS_API_URL` berisi URL `/exec` Anda, lalu simpan.
3. Buat repository **Public** di <https://github.com/new> (misalnya `koreksipg`). **Jangan** centang "Add a README".
4. Di folder frontend, buka PowerShell (klik kolom alamat File Explorer → ketik `powershell` → Enter), lalu jalankan satu per satu:
   ```
   git init
   git add .
   git commit -m "KoreksiPG v1.1.1"
   git branch -M main
   git remote add origin https://github.com/USERNAME/koreksipg.git
   git push -u origin main
   ```
   Bila diminta password, GitHub hanya menerima **Personal Access Token** (<https://github.com/settings/tokens>, centang **repo**). Layar memang tidak menampilkan apa pun saat token ditempel.
5. Di repository: **Settings → Pages** → Source **Deploy from a branch** → Branch **main / (root)** → **Save**. Centang **Enforce HTTPS**. HTTPS wajib agar kamera HP bisa dipakai.
6. Tunggu 1–2 menit. Situs aktif di `https://USERNAME.github.io/koreksipg/`.

**Update berikutnya:** `git add .` → `git commit -m "keterangan"` → `git push`. Bila mengubah berkas frontend, naikkan angka `?v=` di `index.html` dan `VERSI` di `sw.js` agar HP pengguna mengambil versi baru.

## C. Setelan awal admin

1. Buka `https://USERNAME.github.io/koreksipg/#/admin/masuk`, lalu masuk dengan sandi admin dari langkah A6.
2. **Pengaturan → Kunci AI (Gemini)**:
   - Buat API key gratis di <https://aistudio.google.com/apikey>. Kunci baru Google diawali `AQ.`; kunci lama `AIza…` juga diterima. Tempel kuncinya, tekan **Simpan**, lalu **Uji Kunci AI**.
   - Model bawaan: `gemini-2.5-flash`. Bila uji menyebut model tidak tersedia/kuota 0 (proyek baru tidak selalu mendapat akses ke model lama), ganti kolom **Model** dengan model Gemini *flash* terbaru yang tercantum di AI Studio, lalu uji lagi.
3. **Pengaturan**: isi kuota gratis, nominal donasi, bank, no. rekening, atas nama, dan **No. WhatsApp Admin** (format `62812…`), lalu **Simpan Pengaturan**. Unggah gambar QRIS bila ada.
4. **Keamanan**: ganti sandi admin (minimal 10 karakter, berisi huruf dan angka).
5. Bagikan alamat situs ke guru, misalnya lewat grup WhatsApp. Guru cukup mengisi nama dan sekolah.

## D. Pasang di HP (opsional)

- **Android (Chrome):** menu ⋮ → **Instal aplikasi** / **Tambahkan ke layar utama**.
- **iPhone (Safari):** tombol Bagikan → **Tambahkan ke Layar Utama**.

---

## Cara kerja singkat

**Guru:**
1. Isi nama dan sekolah, lalu simpan **kode pemulihan** (`KPG-XXXXXX`).
2. Buat ujian, tentukan jumlah soal, dan isi kunci jawaban.
3. **Unduh Lembar Jawaban** lalu cetak.
4. Foto lembar jawaban siswa.
5. Periksa hasilnya dan simpan.

Setelah koreksi gratis habis, muncul pop-up donasi. Guru transfer, lalu tekan **Sudah Transfer — Konfirmasi via WhatsApp**. WhatsApp terbuka dengan pesan berisi ID Guru dan ID Donasi.

**Format lembar sendiri (v1.1):** bila sekolah memakai LJK sendiri, guru membuka **Mapel & Siswa → Format LJ → Unggah Format**, memotret lembar **kosong**-nya, memberi nama, dan (opsional) catatan untuk AI, misalnya "jawaban disilang X, nomor 1–25 di kolom kiri". Saat membuat ujian, pilih **Lembar sendiri** → format tersebut. Setiap foto siswa lalu dibandingkan AI dengan contoh lembar kosong itu. Satu format bisa dipakai untuk banyak ujian.

**Admin:** buka **Donasi**, cari ID Donasi, cek mutasi rekening, lalu tekan **Terima**. Guru otomatis mendapat akses tanpa batas.

## Keamanan

- Kunci AI, sandi admin (dalam bentuk hash + salt), dan secret sesi disimpan di **Script Properties**. Semuanya tidak ada di kode, Sheets, maupun frontend.
- Satu-satunya nilai di frontend adalah URL `/exec`. Nilai ini bukan rahasia; setiap permintaan diperiksa token di server.
- Foto lembar jawaban dan bukti transfer tersimpan privat di Drive pemilik. Guru hanya bisa membuka datanya sendiri; ini dicek di server.
- Masuk admin dikunci 15 menit setelah 5 kali salah sandi.
- **Jangan** membagikan spreadsheet database dan **jangan** menambah editor proyek Apps Script sembarangan. Editor bisa melihat Script Properties.
- Curiga ada kebocoran? Jalankan `rotasiSecretSesi`. Semua guru keluar dan bisa masuk lagi dengan kode pemulihan.

## Kinerja

Hasil uji dengan latensi buatan 1 detik per panggilan:

| Momen | Hasil |
|---|---|
| Kembali ke menu yang pernah dibuka | 60–90 ms, 0 panggilan ke server |
| Buka ulang aplikasi (F5) | ±120 ms tampil, disegarkan di latar |
| Simpan nilai → daftar Hasil | 1 panggilan; daftar Hasil langsung tampil |
| Mulai (nama + sekolah) → Beranda | 1 panggilan |
| Simpan 1 baris di server | 0 baca Sheets, 2 tulis |

Bila mengedit data **langsung di Google Sheets**, jalankan `bersihkanCache` di Apps Script, atau tekan **Bersihkan Cache Server** di Pengaturan admin. Tanpa itu, perubahan baru terlihat paling lambat 1 jam kemudian.

## Memperbarui dari versi sebelumnya

1. Di Apps Script, ganti isi semua berkas `.gs` dengan versi baru, simpan.
2. **Deploy → Kelola deployment → ✏ → Versi baru → Deploy** (URL tetap).
3. Tab, kolom, dan folder baru (mis. `Format`, `format_id`, 📂 Format Lembar Jawaban) dibuat **otomatis** saat pertama dipakai. Bila ingin memastikan, jalankan `migrasiSkema`.
4. Frontend: timpa isi folder repo dengan isi zip baru, **kecuali `js/config.js`** (biarkan URL /exec Anda), lalu `git add .` → `git commit` → `git push`.

## Pindah server / akun (impor)

Admin → **Pengaturan → Impor dari Spreadsheet KoreksiPG Lain**:

1. Tempel URL spreadsheet database lama. Spreadsheet itu harus milik akun Google yang sama agar foto di Drive tetap terbaca.
2. Tekan **Pindai (uji)**. Langkah ini hanya menghitung, tidak menulis apa pun.
3. Tekan **Jalankan Impor**.

Impor aman diulang tanpa data dobel. Sumber hanya dibaca. Setelah menambah kolom/tab di versi baru, jalankan `migrasiSkema`.

## Jika ada masalah

| Gejala | Solusi |
|---|---|
| "Konfigurasi belum lengkap" | `js/config.js` masih berisi alamat contoh. Isi URL `/exec`, lalu push ulang. |
| "Server membalas tidak valid" | URL harus berakhiran `/exec`, dan akses deployment harus **Siapa saja**. |
| "Kunci AI belum diisi admin" | Isi Gemini API key di Pengaturan admin. |
| "Kunci AI ditolak Google (401/403)" | Buat kunci baru di AI Studio (format `AQ.` didukung), simpan, lalu tekan **Uji Kunci AI**. |
| "Model … tidak tersedia (kuota 0)" / "tidak ditemukan" | Ganti kolom **Model** di Pengaturan dengan model Gemini flash terbaru dari AI Studio, lalu uji lagi. |
| "Batas pemakaian AI sedang penuh" | Kuota gratis Gemini per menit tercapai. Tunggu 1 menit. |
| Foto "buram/terpotong" | Foto ulang dengan cahaya cukup, lembar tegak, dan 4 tanda sudut terlihat. Kuota tidak berkurang. |
| Kamera tidak menyala | Izinkan akses kamera di browser, atau pakai tombol **Ambil Foto dengan Kamera HP** / **Galeri**. Situs harus HTTPS. |
| Koreksi LJK sekolah selalu gagal | Ketuk foto yang gagal untuk melihat alasannya. Umumnya: lembar terlalu kecil di foto, pantulan lampu, atau jumlah opsi ujian tidak sama dengan LJK (mis. LJK a–d → pilih **A–D**). Foto dengan lembar memenuhi layar; lembar mendatar → putar HP mendatar. |
| Foto lembar sekolah sering salah baca | Unggah **Format LJ** (foto lembar kosong) dan isi catatan cara menjawab, lalu pilih format itu di ujian. Foto contoh harus tegak, utuh, dan tajam. |
| Guru lupa kode pemulihan | Admin → Guru → buka guru → salin kode / **Kirim ke WhatsApp guru**. |
| Kode backend diubah tetapi tidak berpengaruh | **Deploy → Kelola deployment → ✏ → Versi baru → Deploy**. URL tetap sama. |
| Tampilan masih versi lama | Tekan Ctrl+Shift+R. Di HP, tutup aplikasi lalu buka lagi. |

## Batasan yang perlu diketahui

- Tanpa pendaftaran, guru yang menghapus data browser lalu mengisi nama baru akan mendapat kuota gratis lagi. Admin bisa menandai akun ganda di menu Guru.
- Akurasi AI tertinggi pada lembar jawaban standar dari tombol **Unduh Lembar Jawaban**. Guru selalu memeriksa hasil sebelum menyimpan; nomor yang ragu ditandai "?".
- Biaya Gemini API ditanggung pemilik kunci. Tingkat gratis Google cukup untuk pemakaian kecil.
