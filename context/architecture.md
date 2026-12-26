# Architecture Context

> Tanda `[BELUM DIPUTUSKAN: Qn]` merujuk ke Open Questions di
> `progress-tracker.md`. Jangan diisi dengan tebakan.

## Stack

| Layer        | Technology                | Role                                                    |
| ------------ | ------------------------- | ------------------------------------------------------- |
| Framework    | React + Vite + TypeScript | Aplikasi web yang dibuka di browser HP dan laptop       |
| UI           | Tailwind CSS + shadcn/ui  | Tampilan dan komponen dasar                             |
| Auth         | Supabase Auth             | Login dan identitas pengguna                            |
| Database     | Supabase (PostgreSQL)     | Data, hak akses, dan semua hitungan uang resmi          |
| File storage | Supabase Storage          | Foto nota belanja dan bukti bayar                       |
| Hosting      | Netlify                   | Menyajikan aplikasi web                                 |
| Routing      | React Router              | Perpindahan halaman                                     |
| Uji          | Vitest                    | Uji otomatis hitungan uang dan hak akses                |

## System Boundaries

- `src/pages/` — Halaman per rute. Tidak berisi logika bisnis.
- `src/features/produk/` — Data produk, SKU, dan harga.
- `src/features/stok/` — Barang masuk, batch, rusak, hilang,
  pengembalian, dan cek stok fisik.
- `src/features/penjualan/` — Catat penjualan dan hitung sisa.
- `src/features/titipan/` — Data penitip dan pembayaran penitip.
- `src/features/kas/` — Tutup kas dan selisih.
- `src/features/buku-besar/` — Tampilan jurnal dan laporan.
- `src/features/usaha/` — Belanja stok, biaya bahan jasa, dan laba
  usaha sendiri. Tidak menyimpan stok sendiri.
- `src/features/akun/` — Login, peran, dan jadwal.
- `src/components/` — Tombol, tabel, dan form umum.
- `src/lib/` — Koneksi Supabase dan format rupiah.
- `supabase/migrations/` — Tabel, hak akses, dan fungsi jurnal.
- `supabase/tests/` — Uji hitungan uang dan hak akses.
- `supabase/setup/` — SQL bantuan yang dijalankan ketua secara manual,
  misalnya memberi peran. Bukan migrasi.

Batas utama: `src/` hanya menampilkan dan mengirim data. Semua
hitungan uang yang resmi dilakukan di `supabase/`. Angka yang
dihitung di layar hanya pratinjau.

## Storage Model

- **Database (PostgreSQL)**: produk, penitip, pergerakan stok,
  penjualan, kas, jurnal, koreksi, pembayaran, jadwal, fee, akun,
  dan peran.
- **File storage (Supabase Storage)**: foto nota belanja dan bukti
  bayar. Database hanya menyimpan rujukan ke filenya.
- **Cache**: tidak dipakai. Isian yang belum terkirim disimpan
  sementara di HP.
- **Mode offline**: tidak dibuat. Internet sekolah stabil. Kalau
  terputus, petugas mencatat di buku lalu memasukkannya kemudian.

Barang titipan bukan aset koperasi. Stoknya dihitung, tetapi nilainya
tidak masuk akun persediaan.

### Stok dan harga per batch

- Titipan dan milik koperasi memakai tabel produk dan stok yang sama,
  dibedakan oleh pemilik.
- Produk jenis jasa tidak punya batch atau stok. Penjualannya hanya
  menambah kas dan pendapatan.
- Setiap barang masuk membuat satu batch: produk, jumlah, harga setor
  atau harga beli, dan harga jual saat itu.
- Penjualan mengambil batch terlama lebih dulu. Satu penjualan bisa
  terbagi ke dua batch dengan harga berbeda.
- Harga yang tampil ke petugas adalah harga batch terlama yang masih
  ada stoknya.
- Harga pokok usaha sendiri memakai harga beli batch yang terjual.

### Batasan paket gratis Supabase

- Proyek dengan aktivitas rendah selama 7 hari akan dijeda. Data
  tetap ada, tetapi catatan baru tidak bisa masuk sampai proyek
  dilanjutkan. Aplikasi harus menampilkan pesan gagal yang jelas.
- Tidak ada backup otomatis. Bendahara mengekspor data setiap minggu
  dan sebelum libur panjang.

### Batasan paket gratis Netlify

- Setiap rilis ke alamat utama (production deploy) memakai 15 dari 300
  kredit per bulan. Deploy preview dan branch deploy tidak memakai
  kredit per rilis.
- Kalau kredit habis, semua situs di akun itu berhenti sampai bulan
  tagihan berikutnya. Data di Supabase tidak terpengaruh.
- Semua rute diarahkan ke `index.html` lewat `public/_redirects`,
  supaya halaman tidak galat saat dimuat ulang.

## Auth and Access Model

- Pendaftaran umum dimatikan. Ketua membuat akun guru lewat dashboard
  Supabase. Aplikasi belum punya halaman pembuatan akun.
- Pengguna masuk dengan email dan password.
- Hak akses diperiksa di database dengan Row Level Security.
  Menyembunyikan tombol bukan pengamanan.
- Peran rangkap hanya untuk ketua, sekretaris, dan bendahara. Peran
  tambahannya adalah petugas. Guru lain hanya punya satu peran.
- Pencatatan harian hanya bisa dilakukan petugas utama dan pengganti
  yang terjadwal pada hari itu. Database memeriksa jadwalnya.
- Hanya ketua dan sekretaris yang bisa mengubah jadwal.
- "Mengubah uang" selalu berarti membuat baris koreksi, untuk semua
  peran. Tidak ada peran yang bisa mengedit atau menghapus transaksi.

| Peran     | Hak akses                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------ |
| Petugas   | Mencatat barang dan penjualan pada hari jaganya; tutup kas dan serah terima hari itu; membayar penitip harian; mengoreksi catatannya sendiri sebelum tutup kas            |
| Bendahara | Pembayaran mingguan, belanja stok, fee, data penitip, dan koreksi setelah tutup kas                                                   |
| Sekretaris | Produk, harga, jadwal, dan data penitip; koreksi setelah tutup kas; melihat semua laporan. Tidak membayar penitip atau membelanjakan kas |
| Ketua     | Akun, produk, harga, jadwal, dan data penitip; tutup kas dan serah terima untuk tanggal mana pun (termasuk yang terlewat); melihat semua laporan. Semua koreksi dan perubahan harga otomatis muncul di halamannya  |
| Pimpinan  | Hanya melihat laporan                                                                                                    |

## Invariants

1. Total debit selalu sama dengan total kredit di setiap jurnal.
2. Transaksi uang dan jurnal tidak pernah diubah atau dihapus. Salah
   catat diperbaiki dengan baris koreksi yang menyimpan nama dan
   alasan.
3. Transaksi dan jurnalnya tersimpan bersamaan atau gagal bersamaan.
4. Uang disimpan sebagai bilangan bulat rupiah.
5. Harga disalin ke setiap transaksi. Perubahan harga tidak mengubah
   catatan lama.
6. Setiap catatan menyimpan pencatat dan waktunya.
7. Semua tabel memakai Row Level Security.
8. Kunci rahasia Supabase tidak pernah ada di `src/`.
9. Stok barang tidak boleh minus dan tidak bisa diketik langsung.
   Produk jasa tidak pernah punya catatan stok.
10. Uang hak penitip dicatat sebagai utang, bukan pendapatan.
11. SKU tidak berubah dan tidak dipakai ulang, termasuk saat harga
    berubah.
12. Batch terlama selalu terjual lebih dulu.
13. Pencatatan harian ditolak kalau pengguna tidak terjadwal pada hari
    itu. Petugas terjadwal boleh mencatat kapan saja pada hari jaganya,
    termasuk malam hari, sampai kas tanggal itu ditutup.
