# Fitur Aplikasi YB Tech

Aplikasi YB Tech membantu organisasi mengelola absensi, jadwal kerja, tugas, laporan harian, dokumen, dan pengumuman dalam satu tempat. Data dibagi per organisasi dan bisnis, sehingga setiap orang hanya melihat hal yang menjadi haknya.

## Istilah singkat

- **Owner** — pemilik atau pengelola utama organisasi.
- **Admin** — pengelola yang diberi tugas dan izin tertentu oleh Owner.
- **Staf** — karyawan yang melakukan absensi, mengerjakan tugas, dan mengirim laporan harian.

## Siapa melakukan apa

| Peran | Fokus utama |
| --- | --- |
| Owner | Mengelola organisasi, bisnis, orang, jadwal, pengajuan, tugas, laporan, pengumuman, dan melihat seluruh aktivitas. |
| Admin | Mengelola bagian yang diizinkan Owner, biasanya terbatas pada bisnis tertentu. |
| Staf | Melakukan absensi, melihat jadwal, mengerjakan tugas, membuat laporan harian, dan mengajukan izin atau koreksi. |

---

## 1. Akun dan profil

- **Masuk dan daftar** — Staf dapat mendaftar dengan nama, nomor telepon, jabatan, email, kata sandi, dan memilih tempat bekerja. Setelah mendaftar, akun menunggu persetujuan Owner.
- **Lupa kata sandi** — pengguna dapat meminta tautan penggantian kata sandi melalui email.
- **Status akun** — aplikasi memberi keterangan jika pendaftaran masih diproses, akses dinonaktifkan, atau peran belum diatur.
- **Edit profil** — semua pengguna dapat memperbarui foto profil, nomor telepon, jabatan, dan identitas karyawan.

## 2. Dashboard atau ringkasan utama

- **Dashboard Owner** — menampilkan kehadiran hari ini, jumlah Staf aktif, tugas berjalan, pekerjaan yang menunggu review, grafik kehadiran, kondisi tiap bisnis, dan aktivitas terbaru. Owner juga bisa langsung meninjau pendaftaran atau membuat tugas baru.
- **Dashboard Admin** — menampilkan ringkasan kehadiran, Staf pada bisnis yang dikelola, tugas berjalan, dan pekerjaan yang perlu tindak lanjut sesuai izin yang dimiliki.
- **Dashboard Staf** — menampilkan tombol absensi, status kehadiran hari ini, jadwal kerja, ringkasan tugas, riwayat absensi terakhir, dan profil.

## 3. Organisasi dan bisnis

- **Beberapa organisasi** — Owner dapat membuat dan berpindah antar-organisasi.
- **Beberapa bisnis** — Owner dapat menambah, mengubah, mengaktifkan, menonaktifkan, dan menghapus bisnis dalam satu organisasi.
- **Pendaftaran bisnis** — tiap bisnis dapat membuka atau menutup pendaftaran Staf baru.
- **Transfer Staf** — Staf dapat dipindahkan ke bisnis lain tanpa menghapus riwayat absensi dan tugas lama.
- **Hapus bisnis dengan aman** — penghapusan permanen memerlukan konfirmasi kata sandi Owner. Riwayat absensi, tugas, dan laporan tetap tersimpan.

## 4. Kelola Owner, Admin, dan Staf

- **Owner** — Owner dapat menambah Owner lain, melihat daftar Owner, mengaktifkan atau menonaktifkan akses, dan mencabut akses. Owner terakhir tidak bisa dihapus.
- **Admin** — Owner dapat menambah Admin, memilih bisnis yang dikelola, dan mengatur izin per bisnis. Izin mencakup kelola Staf, kelola jadwal, lihat absensi, setujui izin/cuti, setujui koreksi absensi, kelola lembur, lihat laporan, kelola tugas, dan review laporan pekerjaan.
- **Staf** — Owner dan Admin dapat mencari Staf, menyaring status dan bisnis, mengaktifkan atau menonaktifkan akun, mereset kata sandi, melihat tugas, dan memberikan tugas cepat.
- **Pemindahan Staf** — Owner dapat memindahkan Staf antar-bisnis; Admin hanya melihat Staf pada bisnis yang ditugaskan kepadanya.

## 5. Absensi GPS

- **Check-in dan check-out** — Staf melakukan absensi melalui aplikasi dengan bantuan GPS. Aplikasi menampilkan jarak dari titik kantor dan hasil pengecekan lokasi.
- **Lokasi kantor dan radius** — Owner mengatur nama lokasi, koordinat, tautan Google Maps, dan radius absensi untuk tiap bisnis.
- **Absen di luar lokasi** — Staf dapat menandai absen di luar lokasi dan wajib mengisi keterangan. Pengajuan ini menunggu persetujuan Owner atau Admin.
- **Absen di luar jadwal** — jika Staf check-out tanpa jadwal, aplikasi membuat pengajuan lembur otomatis yang tetap menunggu persetujuan.
- **Check-out setelah laporan** — tombol check-out baru tersedia setelah laporan harian hari itu dikirim.
- **Riwayat harian** — Staf melihat ringkasan absensi terakhir pada dashboard.

## 6. Tracking lokasi Staf

- **Peta langsung** — Owner melihat peta lokasi Staf yang sedang membuka aplikasi dan mengizinkan GPS.
- **Status lokasi** — aplikasi menampilkan apakah Staf berada di dalam radius, di luar radius, akurasi rendah, atau sudah lama tidak aktif.
- **Filter bisnis** — peta dapat difokuskan pada bisnis tertentu dan titik kantor beserta radiusnya ditampilkan di peta.
- **Pembaruan otomatis** — lokasi diperbarui berkala selama aplikasi terbuka dan berhenti saat pengguna keluar.

## 7. Jadwal dan shift

- **Buat shift** — Owner atau Admin dapat membuat shift dengan nama, jam masuk, jam pulang, waktu istirahat, toleransi keterlambatan, dan hari kerja.
- **Tetapkan jadwal** — jadwal dapat diberikan ke banyak Staf untuk rentang tanggal dan hari tertentu. Aplikasi menunjukkan jumlah jadwal yang akan dibuat dan jadwal yang bentrok akan dilewati.
- **Ubah atau batalkan jadwal** — perubahan menggunakan tanggal efektif, sehingga riwayat absensi lama tidak ditulis ulang.
- **Lihat per karyawan** — Owner dapat memilih bisnis lalu menyaring satu Staf untuk melihat seluruh jadwalnya; daftar juga menunjukkan jumlah jadwal per Staf.
- **Jadwal Staf** — Staf melihat jadwal kerja per bulan dan kartu “Jadwal hari ini” pada dashboard.

## 8. Pengajuan

Staf dapat mengajukan:

- **Izin** dan **cuti** dengan tanggal mulai, tanggal selesai, dan alasan.
- **Absensi di luar lokasi**, lengkap dengan keterangan dan tindakan yang diizinkan.
- **Koreksi absensi**, misalnya mengubah waktu check-in atau check-out dengan alasan dan bukti foto.
- **Lembur**, dengan tanggal serta jam mulai dan selesai; durasi dihitung otomatis.

Owner atau Admin dapat melihat pengajuan yang menunggu, membuka bukti foto, lalu memilih **Setujui** atau **Tolak** dengan catatan opsional. Setelah diproses, pemohon mendapat notifikasi.

## 9. Tugas dan subtugas

- **Buat tugas** — Owner atau Admin membuat tugas untuk satu atau beberapa Staf, lengkap dengan bisnis, kategori, judul, deskripsi, instruksi, deadline, prioritas, dan format laporan.
- **Format laporan** — pilihannya adalah laporan tertulis, checklist, bukti foto, bukti dokumen, atau kombinasi.
- **Bukti kerja** — Staf dapat mengunggah foto atau dokumen, baik sebagai bukti utama maupun bukti tiap item checklist.
- **Subtugas** — tugas besar dapat dibagi menjadi subtugas. Progres tugas induk dihitung dari subtugas yang telah disetujui.
- **Review dan revisi** — Owner atau Admin dapat menyetujui laporan atau meminta revisi. Admin dapat menyusun laporan akhir yang kemudian disetujui Owner.
- **Tugas Staf** — Staf melihat, mencari, dan menyaring tugas, lalu memperbaruinya dari “Dikerjakan” hingga “Menunggu review”.

## 10. Laporan harian

- **Catatan harian** — Staf menulis pekerjaan yang dilakukan pada tanggal tertentu, lalu menyimpan draf atau mengirim laporan.
- **Tugas otomatis** — tugas dengan deadline hari ini otomatis masuk ke laporan harian.
- **Lampiran** — Staf dapat mengunggah beberapa foto atau dokumen sekaligus.
- **Status laporan** — status meliputi Draf, Dikirim, Ditinjau, dan Perlu revisi.
- **Review tim** — Owner atau Admin melihat laporan harian tim, membuka bukti, memberi catatan, meminta revisi, menandai ditinjau, serta menyetujui atau merevisi tiap tugas.

## 11. Laporan dan ekspor absensi

- **Filter laporan** — pilih rentang tanggal, bisnis, dan Staf; tersedia tombol cepat “Hari ini” dan “Bulan ini”.
- **Ringkasan** — laporan menampilkan total entri, jumlah Staf, total jam kerja, jam absolut, lembur disetujui, hadir, terlambat, dan alpa.
- **Rincian per Staf** — ringkasan dapat dibuka menjadi rincian harian, mingguan, dan bulanan.
- **Ekspor** — laporan dapat diunduh sebagai PDF atau Excel untuk data lengkap.
- **Aturan perhitungan** — yang dihitung sebagai lembur dan izin/cuti adalah pengajuan yang sudah disetujui. Tabel menampilkan 100 baris pertama; unduh ekspor untuk melihat seluruh data.

## 12. Dokumen dan lampiran

- **File manager** — semua foto dan dokumen yang diunggah dari tugas, pengajuan, dan laporan harian dikumpulkan dalam satu tempat.
- **Pratinjau dan unduh** — gambar ditampilkan sebagai pratinjau, PDF dibuka langsung, dan berkas lain dapat diunduh.
- **Penghapusan** — Owner, pengunggah, atau Admin pada bisnis yang diakses dapat menghapus berkas.
- **Akses** — Owner melihat berkas organisasi, Admin melihat berkas bisnis yang ditugaskan, dan Staf hanya melihat berkasnya sendiri.

## 13. Pengumuman

- **Teks atau gambar** — Owner dapat membuat pengumuman berupa teks atau gambar. Gambar yang diterima adalah JPG/PNG dengan ukuran maksimal 10 MB.
- **Penerima** — pengumuman ditujukan ke semua Staf pada satu bisnis atau hanya beberapa Staf tertentu.
- **Jadwal tampil** — pengumuman dapat tampil sekali pada tanggal tertentu, setiap hari dalam rentang, atau hanya pada hari yang dipilih.
- **Durasi** — lama tampil dapat diatur 5–60 detik, dengan nilai awal 10 detik.
- **Pengumuman Staf** — saat masuk, pengumuman aktif muncul otomatis sekali dan tidak muncul lagi setelah ditandai sudah dilihat.

## 14. Notifikasi

- **Kotak masuk** — ikon lonceng menampilkan jumlah notifikasi belum dibaca dan membuka daftar notifikasi.
- **Penandaan** — notifikasi dapat ditandai satu per satu atau langsung semua sebagai sudah dibaca.
- **Jenis notifikasi** — aplikasi memberi tahu antara lain pendaftaran baru, persetujuan atau penolakan, jadwal baru, pengajuan, tugas baru, deadline mendekat, tugas terlambat, laporan dikirim atau direvisi, dan laporan harian.
- **Pengingat otomatis** — tugas yang akan jatuh tempo dan yang sudah terlambat mendapat pengingat otomatis.

## 15. Audit trail

- **Riwayat permanen** — perubahan penting seperti pendaftaran, persetujuan, perubahan bisnis, lokasi, jadwal, absensi, pengajuan, tugas, laporan, berkas, dan pengumuman tercatat.
- **Siapa melihat** — Owner melihat seluruh aktivitas organisasi; Admin melihat aktivitas pada bisnis yang dikelola. Staf tidak melihat menu ini, tetapi tindakannya tetap tercatat.
- **Isi catatan** — setiap entri menunjukkan aksi, pengguna yang melakukan, target, dan waktu.

---

## Alur singkat sehari-hari

**Staf**

1. Masuk dan melihat dashboard.
2. Check-in sesuai jadwal dan lokasi kantor.
3. Mengerjakan tugas serta mengunggah bukti jika diminta.
4. Menulis dan mengirim laporan harian.
5. Check-out setelah laporan harian terkirim.
6. Mengajukan izin, cuti, koreksi, atau lembur bila perlu.

**Owner atau Admin**

1. Meninjau pendaftaran dan pengajuan yang menunggu.
2. Membuat shift dan menetapkan jadwal Staf.
3. Membuat serta memantau tugas dan subtugas.
4. Meninjau laporan pekerjaan dan laporan harian.
5. Membuat pengumuman dan melihat laporan absensi.
6. Memantau dashboard dan riwayat aktivitas.

## Aturan penting yang perlu diketahui

| Topik | Aturan |
| --- | --- |
| Absensi | Satu kali check-in dan satu kali check-out per hari. Check-out memerlukan laporan harian yang sudah dikirim. |
| Lokasi | Radius absensi 10–5000 meter, nilai awal 100 meter. Akurasi GPS lebih dari 150 meter ditolak. |
| Absen di luar lokasi | Wajib mengisi keterangan dan menunggu persetujuan Owner atau Admin. |
| Lembur | Dibuat otomatis saat absen di luar jadwal, tetapi tetap memerlukan persetujuan. |
| Berkas | Gambar, PDF, DOC, dan DOCX dengan ukuran maksimal 10 MB per berkas. |
| Jadwal | Sekali penetapan maksimal 31 hari, 100 Staf, dan 400 jadwal. Jadwal yang bentrok dilewati. |
| Laporan absensi | Tabel menampilkan 100 baris pertama dan maksimal 400 hari per rentang. Gunakan ekspor untuk data lengkap. |
| Pengumuman | Durasi tampil 5–60 detik; gambar berformat JPG/PNG maksimal 10 MB. |
| Kata sandi | Minimal 6 karakter. Owner terakhir tidak dapat dihapus. |
| Zona waktu | Seluruh catatan waktu menggunakan Waktu Indonesia Barat. |
