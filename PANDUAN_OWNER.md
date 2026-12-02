# Panduan Penggunaan — Owner

Panduan ini membantu Owner menjalankan aplikasi dari awal hingga pekerjaan harian. Untuk daftar lengkap fitur, lihat [FITUR.md](FITUR.md).

## Sebelum mulai

- Akun Owner harus aktif. Jika akun dinonaktifkan, aplikasi menampilkan **“ACCESS REMOVED / No longer active.”**
- Siapkan minimal satu organization. Organization baru bisa dibuat langsung dari pemilih di sidebar.
- Bisnis yang ingin dipakai harus aktif. Bisnis nonaktif tidak muncul dalam pemilih cakupan.
- Untuk absensi GPS, Staf perlu mengizinkan lokasi pada browser dan membuka aplikasi melalui koneksi aman (HTTPS).
- Berkas yang diunggah maksimal **10 MB** per file. Jenis yang diterima: gambar, PDF, DOC, dan DOCX.

## Menu yang Anda gunakan

| Area | Label di aplikasi |
| --- | --- |
| Sidebar utama | **Overview, Bisnis, Registrasi, Karyawan, Owners, Admins, Pengajuan, Tracking karyawan, Jadwal & shift, Tugas, Laporan, Laporan harian, Audit trail, Pengumuman, File** |
| Sidebar bawah | Pemilih organization, **Lokasi & radius**, avatar + **Edit profil**, tombol **Keluar** |
| Atas | **Buka menu**, **Pilih tanggal data dashboard**, **Notifikasi** |
| Dashboard | **Buat tugas baru**, **Lihat laporan**, **Review registrations**, **Check pending reports**, filter **Semua aktivitas** |

---

## 1. Masuk pertama

1. Buka aplikasi. Tab **Masuk** sudah aktif pada halaman **Masuk ke workspace**.
2. Isi **Email** dan **Password**. Gunakan **Lihat** untuk menampilkan kata sandi, atau **Lupa password?** jika lupa.
3. Klik **Masuk**.
4. **Hasil yang diharapkan:** halaman **Overview** menampilkan **KEHADIRAN HARI INI**, **KARYAWAN AKTIF**, **TUGAS BERJALAN**, **MENUNGGU REVIEW**, grafik **Attendance pulse**, **Business health**, dan **Recent activity**.

Jika muncul **“ROLE NOT CONFIGURED / Access pending.”**, hubungkan akun Anda ke peran Owner terlebih dahulu.

## 2. Menyiapkan organization dan bisnis

### Membuat organization

1. Di sidebar, klik pemilih organization yang masih bertuliskan **Memuat organization...**
2. Pilih **+ Buat organization baru**.
3. Isi nama pada pertanyaan **Nama organization baru**, lalu konfirmasi.
4. Halaman dimuat ulang dan organization baru menjadi aktif.

### Menambah atau mengubah bisnis

1. Klik **Bisnis** di sidebar. Modal **Your businesses** terbuka.
2. Isi **Nama bisnis** dan **Kota** pada form **Tambah bisnis**, lalu klik **Tambah bisnis**.
3. Bisnis baru muncul dalam **Daftar bisnis** dengan status **Aktif** dan tombol **Registrasi terbuka**.
4. Untuk mengubah, klik **Edit**, perbaiki data, lalu klik **Simpan perubahan**.
5. Klik **Registrasi terbuka** atau **Registrasi ditutup** untuk mengatur apakah Staf boleh mendaftar.
6. Klik **Aktifkan** atau **Nonaktifkan** untuk mengubah status bisnis.
7. Untuk memindahkan Staf, buka panel **Transfer employee**, pilih **Employee** dan **Bisnis tujuan**, lalu klik **Transfer employee**.
8. Untuk menghapus bisnis, klik **Hapus**, lalu **Hapus permanen** dan masukkan **Password owner** saat diminta. Riwayat absensi, tugas, dan laporan tetap tersimpan.

### Memilih cakupan data

1. Klik pemilih **Semua bisnis** di sidebar.
2. Pilih **Semua bisnis** untuk melihat seluruh organization, atau pilih satu bisnis untuk fokus pada bisnis tersebut.
3. Judul dan angka pada dashboard ikut menyesuaikan cakupan yang dipilih.

## 3. Menyetujui pendaftaran Staf

1. Klik **Registrasi** di sidebar, atau klik **Review registrations** pada dashboard.
2. Modal **Employee registrations** menampilkan nama, email, bisnis, dan tombol **Approve** serta **Reject**.
3. Klik **Approve** untuk memberikan akses, atau **Reject** untuk menolak.
4. Isi catatan jika diminta, lalu konfirmasi.
5. **Hasil yang diharapkan:** Staf mendapat notifikasi, dan daftar pendaftaran diperbarui. Jika tidak ada pendaftar, tampil **All clear.**

Staf yang belum disetujui masih melihat layar **Almost there.** dan belum bisa memakai fitur.

## 4. Menambah Admin dan mengatur izin

1. Klik **Admins** di sidebar. Modal **Admin management** terbuka.
2. Isi **Nama lengkap** dan **Email perusahaan**, lalu klik **Tambah Admin**.
3. Akun Admin akan menerima tautan pembuatan password melalui email.
4. Untuk mengatur hak akses, klik **Atur akses** pada Admin tersebut.
5. Pada **Akses bisnis dan permission**, centang minimal satu bisnis.
6. Centang izin yang diperlukan per bisnis: **Kelola employee, Kelola jadwal, Lihat absensi, Setujui izin/cuti, Setujui koreksi absensi, Kelola lembur, Lihat laporan, Kelola tugas, Review laporan pekerjaan**.
7. Klik **Simpan akses**.
8. Gunakan **Nonaktifkan** atau **Aktifkan** untuk mengubah status akses.

Untuk menambah Owner lain, buka **Owners**, lalu **Tambah Owner**. Gunakan **Hapus akses** untuk mencabut akses. Owner terakhir tidak bisa dihapus.

## 5. Mengatur lokasi dan radius absensi

1. Klik **Lokasi & radius** di bagian bawah sidebar. Modal **Lokasi absensi** terbuka.
2. Pilih **Pilih bisnis**, lalu isi **Nama lokasi**.
3. Opsional: tempel **Link Google Maps** dengan pin berformat `@latitude,longitude`. Koordinat akan terisi otomatis.
4. Periksa **Latitude** dan **Longitude**.
5. Isi **Radius absensi (meter)**. Nilai minimum 10, maksimum 5000, nilai awal 100. Untuk kantor, 50–100 meter umumnya cukup.
6. Pastikan **Lokasi aktif untuk absensi** tercentang, lalu klik **Simpan lokasi**.
7. **Hasil yang diharapkan:** pengaturan tersimpan dan tercatat dalam audit trail.

Jika muncul pesan tentang nama/koordinat atau radius, perbaiki field yang ditandai.

## 6. Membuat shift dan menetapkan jadwal

### Membuat shift

1. Klik **Jadwal & shift** di sidebar.
2. Pilih **Bisnis**, lalu klik **Buat shift**.
3. Isi **Nama shift**, **Jam masuk**, **Jam pulang**, **Istirahat (menit)**, **Toleransi (menit)**, dan **Hari kerja**.
4. Klik **Simpan shift**. Shift muncul dalam daftar **Shift tersimpan** dan bisa diedit atau dihapus.

### Menetapkan jadwal Staf

1. Masih di halaman **Jadwal & shift**, buka panel **Jadwal karyawan** dan pilih **Bisnis**.
2. Klik **Tetapkan jadwal**.
3. Centang **Karyawan** yang akan dijadwalkan.
4. Pilih **Shift**, lalu isi **Tanggal mulai**, **Tanggal selesai**, **Hari yang dijadwalkan**, dan **Tanggal efektif**.
5. Perhatikan pratinjau jumlah tanggal dan jadwal yang akan dibuat.
6. Klik **Tetapkan jadwal**.
7. **Hasil yang diharapkan:** muncul ringkasan jumlah jadwal yang dibuat dan jadwal yang dilewati, lalu Staf menerima notifikasi.

### Melihat jadwal per karyawan

1. Masih di halaman **Shift & jadwal**, gulir ke panel **Jadwal per karyawan**.
2. Pastikan **Bisnis** pada panel **Jadwal karyawan** sudah dipilih.
3. Gunakan filter **Karyawan** untuk memilih satu Staf, atau biarkan **Semua karyawan** untuk melihat daftar per Staf.
4. **Hasil yang diharapkan:** setiap Staf tampil sebagai grup berisi jadwalnya, lengkap dengan tanggal, shift, status, jumlah jadwal, serta tombol **Edit** dan **Hapus**.

Untuk mengubah jadwal, klik **Edit** pada baris jadwal, sesuaikan **Shift**, **Tanggal jadwal**, **Tanggal efektif**, atau status **Aktif/Dibatalkan**, lalu klik **Simpan perubahan**.

Sekali penetapan maksimal 31 hari, 100 Staf, dan 400 jadwal. Jadwal yang bentrok dengan jadwal aktif akan dilewati.

## 7. Membuat tugas, subtugas, dan meninjau laporan

1. Klik **Tugas** di sidebar, atau tombol **Buat tugas baru** pada dashboard.
2. Klik **Buat tugas**.
3. Isi **Bisnis**, centang **Penerima**, pilih **Kategori** atau buat **Kategori baru**, lalu isi **Judul tugas**, **Deskripsi**, dan opsional **Instruksi kerja**.
4. Pilih **Format laporan**: laporan tertulis, checklist, bukti foto, bukti dokumen, atau kombinasi.
5. Tentukan **Persyaratan bukti**, izin unggah foto/dokumen per item checklist, **Lampiran URL**, **Deadline**, **Prioritas**, dan **Checklist**.
6. Klik **Buat tugas**.
7. Klik **Lihat detail** pada tugas untuk melihat progres, instruksi, lampiran, checklist, subtugas, dan laporan.
8. Untuk membagi tugas besar, klik **Buat subtugas**, isi judul dan penerima, lalu klik **Buat subtugas**.
9. Untuk meninjau laporan Staf, klik **ACC** atau **Revisi** pada baris laporan dan isi **Catatan review (opsional)** jika perlu.
10. Setelah semua subtugas disetujui dan Admin mengirim **Laporan akhir**, buka detail tugas lalu pilih **Setujui akhir** atau **Revisi akhir**.

Aksi lain yang tersedia di detail tugas: **Selesaikan tugas**, **Batalkan**, **Arsipkan**, dan **Pulihkan**.

## 8. Meninjau pengajuan

1. Klik **Pengajuan** di sidebar. Halaman **Review pengajuan** terbuka.
2. Pilih pengajuan yang masuk: **Izin**, **Cuti**, **Absensi di luar lokasi**, **Koreksi absensi**, atau **Lembur**.
3. Baca alasan dan bukti foto jika ada. Penanda **AUTO · di luar jadwal · N menit** berarti pengajuan dibuat otomatis oleh sistem.
4. Klik **Setujui** atau **Tolak**, lalu isi **Catatan review (opsional)** jika diperlukan.
5. **Hasil yang diharapkan:** koreksi diterapkan, status lembur diperbarui, dan Staf menerima notifikasi.

Lembur tidak otomatis disetujui. Anda tetap perlu memilih **Setujui** agar dihitung dalam laporan.

## 9. Melihat tracking lokasi Staf

1. Klik **Tracking karyawan** di sidebar.
2. Lihat angka **AKTIF**, **STALE**, dan **TOTAL**.
3. Gunakan filter **Bisnis** untuk membatasi data.
4. Klik **Pusatkan peta** jika tampilan peta perlu dikembalikan ke lokasi bisnis.
5. Klik nama Staf pada daftar untuk memusatkan peta ke lokasinya.
6. Status yang mungkin muncul: **Dalam radius · N m**, **Di luar radius · N m**, **Akurasi rendah · N m**, atau **Tidak aktif lebih dari 2 menit**.

Label **Live · update 30 detik** menandakan data diperbarui berkala.

## 10. Membuat pengumuman

1. Klik **Pengumuman** di sidebar.
2. Pilih **Bisnis tujuan**.
3. Pilih **Jenis pengumuman**: **Teks** atau **Gambar**.
4. Isi **Judul** dan **Isi pengumuman**. Untuk gambar, klik **Pilih gambar** pada **Gambar pengumuman** (JPG/PNG, maksimal 10 MB).
5. Tentukan **Penerima**: semua Staf pada bisnis tersebut, atau sebagian Staf tertentu.
6. Pilih **Jadwal tampil**: **Sekali pada tanggal**, **Setiap hari dalam rentang**, atau **Hari tertentu dalam rentang**.
7. Isi **Mulai**, **Sampai**, **Hari tampil** jika diperlukan, dan **Durasi tampil (detik)** antara 5–60. Nilai awal 10 detik.
8. Klik **Simpan pengumuman**.
9. Pengumuman muncul dalam **Daftar pengumuman** dan bisa diedit atau dihapus.

Staf akan melihat popup pengumuman otomatis saat masuk aplikasi.

## 11. Meninjau laporan harian dan laporan absensi

### Laporan harian tim

1. Klik **Laporan harian** di sidebar.
2. Pilih **Tanggal**, filter **Bisnis**, dan gunakan kolom **Cari** untuk mencari Staf.
3. Klik nama Staf untuk membuka detail berisi **Catatan harian**, **Tugas**, foto bukti, dan **Lampiran**.
4. Klik **Minta revisi** jika perlu perbaikan, atau **Tandai ditinjau** jika sudah sesuai.
5. Pada tiap tugas, klik **ACC** atau **Revisi**. Tersedia pula **Buat subtugas**.

### Laporan absensi

1. Klik **Laporan** di sidebar, atau **Lihat laporan** pada dashboard.
2. Isi **Dari tanggal** dan **Sampai tanggal**, pilih **Bisnis** dan Staf. Alternatif: klik **Hari ini** atau **Bulan ini**.
3. Klik **Muat laporan**.
4. Ringkasan menampilkan **Total entri**, **Karyawan**, **Total jam kerja**, **Jam absolut**, **Lembur disetujui**, **Hadir**, **Terlambat**, dan **Alpa**.
5. Klik ringkasan Staf untuk melihat rincian **Harian**, **Mingguan**, atau **Bulanan**.
6. Klik **Ekspor PDF** atau **Ekspor Excel** untuk mengunduh data lengkap.

Tabel hanya menampilkan 100 baris pertama. Gunakan ekspor untuk melihat seluruh data.

## 12. Notifikasi, audit trail, profil, dan keluar

1. Klik ikon **Notifikasi** di bagian atas untuk membuka kotak masuk. Gunakan **Tandai dibaca** atau **Tandai semua dibaca**.
2. Klik **Audit trail** untuk membuka **Aktivitas penting**. Tabel menampilkan **AKSI**, **AKTOR**, **TARGET**, dan **WAKTU**. Riwayat ini permanen dan tidak dapat diubah.
3. Klik avatar lalu **Edit profil** untuk mengubah foto, nomor telepon, jabatan, atau identitas karyawan.
4. Klik tombol **Keluar** di sidebar bawah untuk logout.

---

## Alur harian ringkas

1. Buka dashboard dan periksa angka kehadiran serta pekerjaan yang menunggu review.
2. Tangani pendaftaran dan pengajuan baru.
3. Pastikan jadwal dan shift sudah sesuai.
4. Buat atau pantau tugas dan laporan akhir.
5. Tinjau laporan harian tim.
6. Muat laporan absensi dan ekspor bila dibutuhkan.
7. Buat pengumuman jika ada informasi penting.
8. Periksa notifikasi dan audit trail.

## Jika ada kendala

| Kendala | Penjelasan dan tindakan |
| --- | --- |
| Staf belum bisa masuk | Status pendaftaran masih menunggu. Buka **Registrasi** lalu klik **Approve**. |
| Absensi ditolak karena lokasi | Periksa **Lokasi & radius**. Radius harus 10–5000 meter dan akurasi GPS Staf tidak boleh lebih dari 150 meter. |
| Check-out tidak tersedia | Staf belum mengirim **Laporan harian**. Ingatkan Staf untuk mengirimnya terlebih dahulu. |
| Jadwal tidak muncul | Cek rentang tanggal, hari yang dipilih, dan bentrok jadwal. Jadwal yang bentrok akan dilewati. |
| Izin Admin terlalu luas atau terlalu sempit | Buka **Admins**, klik **Atur akses**, lalu perbaiki centangan bisnis dan izin. |
| Unggahan gagal | Pastikan berkas berformat gambar, PDF, DOC, atau DOCX dan ukurannya maksimal 10 MB. |
| Laporan kosong | Periksa **Dari tanggal**, **Sampai tanggal**, serta filter bisnis dan Staf. |
| Pengumuman tidak tampil di Staf | Periksa **Bisnis tujuan**, penerima, rentang tanggal, dan status aktif pengumuman. |
