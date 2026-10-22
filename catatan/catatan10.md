# Catatan Proyek SIKMA (Sesi 10)
**Tanggal:** 19 Oktober 2026
**Fokus Utama:** Perbaikan Auto-Billing SPP Tahun Ajaran & Fitur Tambah/Hapus Tagihan Manual Santri (Penanganan Human Error)

---

## 1. Latar Belakang Masalah
1. **Bug Tagihan Bulan Lampau (Agustus) Tidak Muncul Saat Tarik Data di Oktober:**
   - Sebelumnya, fungsi `autoBilling.generateMonthlySPP` hanya mengecek dan membuat tagihan untuk bulan berjalan (`new Date().getMonth()`).
   - Jika data santri baru ditarik dari SPMB di bulan Oktober, tagihan bulan-bulan sebelumnya (seperti SPP Agustus dan SPP September) tidak pernah otomatis dibuat jika di bulan tersebut script belum dieksekusi.
   - Akibatnya, pada form pembayaran santri baru tersebut di SIKMA, tagihan SPP Agustus tidak muncul di "Daftar Tagihan Belum Lunas".
2. **Keterbatasan Operasional / Human Error:**
   - Kasir/admin tidak memiliki kontrol langsung di halaman transaksi untuk menambahkan tagihan susulan bagi santri tertentu.
   - Kasir/admin tidak bisa menghapus/mengecualikan tagihan santri tertentu (misalnya santri dapat beasiswa/pemutihan, salah input, atau santri pindahan yang tidak perlu membayar bulan-bulan lampau) tanpa harus menghapus master tagihan seluruh lembaga.

---

## 2. Solusi & Fitur Baru yang Diimplementasikan

### A. Otomatisasi SPP Tahun Ajaran Penuh (`autoBilling.js`)
- Memperbarui fungsi `generateMonthlySPP()` di `backend/utils/autoBilling.js` menggunakan helper `getAcademicMonthsUpToNow()`.
- Logika ini memastikan seluruh bulan dari awal tahun ajaran (Agustus) hingga bulan berjalan (misal: Agustus, September, Oktober) otomatis terbuat untuk masing-masing lembaga (TPQ, MDT, PAUDQu).
- Memastikan `autoBilling.generateMonthlySPP()` otomatis dipanggil saat proses tarik data SPMB (`pullFromSpmb`) dan saat membaca tagihan santri (`apiGetUnpaidTagihan`).

### B. Fitur Tambah Tagihan Manual Langsung di Form Transaksi
- **Modal Tambah Tagihan Manual (`views/transaksi_form.ejs`):**
  - Dilengkapi tombol cepat pilihan tagihan (SPP Agustus, September, Oktober, Seragam, Buku/Kitab) dan nominal preset (150rb, 100rb, 75rb, 50rb).
  - Pilihan cakupan fleksibel:
    1. *Khusus Santri Ini*: Mengaitkan tagihan dengan `santriId` spesifik.
    2. *Semua Santri*: Membuat tagihan global untuk satu lembaga.
- **Backend API (`POST /api/tagihan/manual`):**
  - Menerima input, memvalidasi data, menyimpan ke tabel `Tagihan`, dan mencatat riwayat di `LogAktivitas`.
  - Frontend langsung memperbarui daftar tagihan via AJAX tanpa memuat ulang (*reload*) halaman.

### C. Fitur Hapus / Pengecualian Tagihan Santri (Penanganan Human Error)
- **Tombol Hapus (Ikon 🗑️) di Tiap Baris Tagihan:**
  - Ditambahkan pada setiap baris item tagihan di kotak "Daftar Tagihan Belum Lunas".
  - Dilengkapi dialog konfirmasi untuk mencegah klik tidak sengaja.
- **Model & Tabel Baru `TagihanSantriExclusion`:**
  - Jika tagihan adalah tagihan khusus santri: Tagihan langsung dihapus secara aman dari database (jika belum ada riwayat pembayaran).
  - Jika tagihan adalah tagihan global (berlaku untuk semua santri): Sistem mencatat pengecualian di tabel `TagihanSantriExclusion`. Hal ini memastikan tagihan **hanya hilang untuk santri tersebut**, tanpa menghapus atau merusak data tagihan santri lain.
- **Backend API (`POST /api/tagihan/remove-santri`):**
  - Memvalidasi agar tagihan yang sudah memiliki riwayat pembayaran tidak dapat dihapus sembarangan.
  - Mencatat aksi penghapusan di `LogAktivitas`.
- **Integrasi Laporan Tunggakan (`tunggakanController.js`):**
  - Halaman Laporan Tunggakan disesuaikan agar membaca `santriId` dan mengecualikan tagihan yang ada di `TagihanSantriExclusion`, sehingga laporan tunggakan 100% sinkron dan akurat.

---

## 3. Penyempurnaan Tambahan (Feedback User):
1. **Awal Tahun Ajaran Dimulai Juli (Bukan Agustus):**
   - Menyesuaikan `getAcademicMonthsUpToNow()` di `autoBilling.js` agar dimulai dari bulan **Juli** (index 6), sehingga tagihan SPP Juli otomatis tersedia dan terbaca.
2. **Penggantian Tombol Chip Menjadi Dropdown Ramping (Anti-Penuh):**
   - Pertanyaan user: *"jika Pilihan Cepat ini makin banyak tagihan nya gimana apakah bakal menuhin tabel disitu atau tidak"*
   - **Solusi:** Tombol-tombol preset statis digantikan dengan **Dropdown Pilihan Cepat (Select)** yang terorganisir rapi dalam kelompok (`optgroup`):
     - **Tagihan yang Pernah Dihapus (Pulihkan Kembali):** Otomatis menampilkan tagihan yang sebelumnya pernah dihapus/dikecualikan untuk santri tersebut agar bisa dipulihkan seketika.
     - **Template SPP 12 Bulan (Juli s/d Juni):** Seluruh bulan tahun ajaran tersedia tanpa memakan tempat ekstra.
     - **Template Biaya Umum / Kegiatan:** Seragam, Buku, Kegiatan Berenang, dll.
     - **Ketik Bebas:** Admin tetap bisa mengetik nama tagihan kustom di kolom teks.
   - Hasilnya, form dan modal tetap ringkas (hanya 1 baris dropdown), bersih, dan tidak akan pernah menumpuk atau memenuhi layar berapapun banyaknya tagihan.
3. **Mekanisme Pemulihan Otomatis (Auto-Restore):**
   - Jika admin menambahkan kembali tagihan yang sebelumnya pernah dihapus (misal: "SPP Juli 2026"), backend `apiCreateManualTagihan` secara cerdas menghapus catatan pengecualian di `TagihanSantriExclusion` sehingga tagihan master tersebut langsung kembali aktif tanpa membuat duplikat data.
4. **Standardisasi Pop-up Notifikasi & Konfirmasi Menyesuaikan Desain Tailwind CSS SIKMA:**
   - Masalah: Browser sebelumnya menampilkan pop-up default bawaan browser (`localhost menyatakan: ...|Ya, Hapus`) yang kaku dan teksnya berantakan karena pipe separator `|`, serta form-form hapus masih memicu dialog bawaan browser.
   - Solusi:
     - Memindahkan penyertaan `<%- include('tailwind_components') %>` ke `views/partials/header.ejs` tepat setelah `<body>` agar komponen modal, method custom, dan event interceptor siap sejak awal sebelum script halaman manapun dieksekusi.
     - Meng-upgrade tampilan visual `#custom-confirm-modal` dan `#custom-alert-modal` di `tailwind_components.ejs` dengan desain modern: glassmorphism backdrop (`backdrop-blur-sm`), sudut membulat `rounded-3xl`, badge ikon berpadu warna lembut (danger: `rose-50`, warning: `amber-50`, info: `indigo-50`, success: `emerald-50`), tombol close (X), serta penyorotan otomatis teks dalam tanda petik (misal: `"Kegiatan Berenang"`) menjadi badge kontras.
     - Menambahkan parameter cache-busting `?v=<%= Date.now() %>` pada pemanggilan `/js/tailwind-components.js` sehingga browser tidak lagi menjalankan script usang dari cache.
     - Menyediakan fungsi `window.customConfirm(message, okText, title)` dan `window.customAlert(message, title)` berbasis Promise untuk semua pemanggilan aksi JavaScript asinkron.
     - Meng-override `window.alert` secara global sehingga seluruh notifikasi `alert(...)` di aplikasi otomatis menggunakan modal Tailwind CSS yang serasi.
     - Menerapkan **Universal Form Interception** pada seluruh form ber-`onsubmit*="confirm("`: menghapus atribut inline native `onsubmit` agar browser tidak memicu dialog bawaan, lalu mengalihkan ke modal Tailwind CSS dengan submit terverifikasi.
     - Memperbarui format pesan konfirmasi pada seluruh form hapus di 8 view (`users.ejs`, `transaksi_laporan.ejs`, `transaksi_form.ejs`, `tagihan.ejs`, `tabungan_laporan.ejs`, `santri_import.ejs`, `santri.ejs`, `infak_laporan.ejs`) dengan format `Pesan|TeksTombol|JudulModal`.
     - Hasilnya, 100% pop-up konfirmasi dan pemberitahuan di seluruh SIKMA kini menggunakan tampilan modal Tailwind CSS yang estetik, konsisten, dan modern.

