# Sistem Koperasi Sekolah

> Tanda `[BELUM DIPUTUSKAN: Qn]` merujuk ke Open Questions di
> `progress-tracker.md`. Jangan diisi dengan tebakan.

## Overview

Aplikasi web untuk mencatat barang, penjualan, dan kas koperasi
sekolah setiap hari, lalu otomatis menghitung hak penitip,
pendapatan koperasi, dan fee petugas. Pengguna utamanya adalah guru
petugas harian yang mencatat lewat HP di sela mengajar. Masalah yang
diselesaikan: koperasi harus bisa berjalan setiap hari tanpa ketua
turun tangan, dan uang bersama harus bisa dipertanggungjawabkan.

Koperasi punya dua sumber pendapatan:

- **Titipan:** barang tetap milik penitip sampai terjual. Koperasi
  hanya mendapat selisih harga jual dan harga setor.
- **Usaha sendiri:** stok dibeli dengan modal koperasi.

## Goals

1. Petugas bisa menyelesaikan pencatatan dan tutup kas tanpa bantuan
   ketua; ketua bisa mengambil alih tutup kas kalau perlu.
2. Angka aplikasi sama dengan catatan buku selama 5 hari sekolah
   berturut-turut pada masa uji coba.
3. Setiap transaksi uang masuk ke buku besar sejak hari pertama,
   lengkap dengan nama pencatat dan waktunya.

## Core User Flow

1. Ketua membuat akun guru. Ketua atau sekretaris mengisi data penitip
   dan produk, serta menyusun jadwal jaga.
2. Petugas terjadwal atau penggantinya masuk ke aplikasi lewat HP.
3. Petugas mencatat barang masuk: pilih produk, isi jumlah. Penitip
   dan harga terisi otomatis dari data produk.
4. Penjualan dicatat menurut jenis barang:
   - ATK, air, dan barang awet: dicatat setiap ada pembeli.
   - Makanan harian: petugas mengisi sisa dan barang rusak sebelum
     tutup, lalu sistem menghitung jumlah terjual. Sisanya dibawa
     pulang penitip hari itu juga.
5. Petugas boleh mencatat kapan saja pada hari jaganya, termasuk malam
   hari dari rumah.
6. Petugas jaga atau ketua menghitung uang di laci dan menutup kas.
   Ketua juga bisa menutup tanggal lalu yang terlewat.
   Sistem menampilkan jumlah yang seharusnya dan selisihnya. Setelah
   ditutup, catatan tanggal itu tidak bisa ditambah lagi.
7. Penitip dibayar sesuai hitungan sistem: makanan harian oleh
   petugas, barang awet mingguan oleh bendahara.
8. Ketua melihat hal yang bermasalah di bagian "Perlu dicek".

## Features

### Produk dan Stok

- Barang titipan dan usaha sendiri memakai daftar produk, stok, dan
  layar penjualan yang sama. Setiap produk punya label pemilik:
  penitip atau koperasi. Jangan membuat tabel stok terpisah.
- Produk milik koperasi tidak punya penitip, harga setor, atau jadwal
  bayar. Barang masuknya dicatat bendahara dengan harga beli. Kalau
  rusak atau hilang, kerugiannya ditanggung koperasi.
- Jenis produk "Jasa", misalnya print dan fotokopi: milik koperasi,
  punya harga jual, tetapi tidak punya stok, batch, atau harga beli.
  Petugas cukup mencatat jumlahnya, misalnya print 10 lembar.
- Bahan jasa, misalnya kertas dan tinta, dicatat bendahara sebagai
  biaya saat dibeli.
- Data penitip: nama, nomor HP/WhatsApp, asal (guru, staf, atau luar
  sekolah), nomor rekening atau e-wallet, dan catatan. Penitip yang
  berhenti ditandai tidak aktif, tidak dihapus. Ketua, sekretaris, dan
  bendahara bisa menambah dan mengubahnya. Setiap perubahan tercatat.
- Data produk: nama, pemilik, jenis, dan harga jual. Khusus titipan
  ditambah penitip, harga setor, dan jadwal setor: harian (oleh petugas
  dari laci), mingguan, dua mingguan, atau bulanan (oleh bendahara).
- SKU dibuat otomatis per jenis, misalnya `MKN-001`, `ATK-001`,
  `MNM-001`, `JSA-001`. SKU tidak berubah dan tidak dipakai ulang.
- Hanya ketua dan sekretaris yang mendaftarkan produk dan mengatur
  harga. Produk baru disampaikan secara lisan, lalu dimasukkan salah
  satu dari keduanya. Tidak ada fitur
  pengajuan produk di aplikasi.
- Produk sejenis dari penitip berbeda didaftarkan sebagai produk
  berbeda.
- Stok berubah hanya lewat kejadian yang tercatat: masuk, terjual,
  rusak, dikembalikan, dan penyesuaian beserta alasan.
- Cek stok fisik: makanan setiap hari, barang awet seminggu sekali.
- Harga baru berlaku setelah stok lama habis. SKU tetap sama. Setiap
  barang masuk disimpan sebagai kelompok (batch) dengan harganya
  sendiri, dan batch terlama terjual lebih dulu.
- Barang titipan rusak dikembalikan ke penitip dan tidak dibayar.
- Barang titipan hilang ditanggung koperasi: penitip tetap dibayar
  sebesar harga setor, dan nilainya menjadi beban koperasi.
- Untuk makanan harian, barang hilang tidak bisa dibedakan dari barang
  terjual. Kehilangan akan terlihat sebagai selisih kas.

### Penjualan dan Kas

- Layar catat penjualan untuk barang awet dan jasa.
- Layar hitung sisa untuk makanan.
- Tutup kas dengan perhitungan selisih.
- Selisih kas disimpan dengan keterangan. Kalau ternyata salah input,
  catatannya dikoreksi dan selisih dihitung ulang. Selisih yang belum
  terjelaskan tetap tampil sebagai "belum selesai".
- Uang kembalian awal Rp20.000 selalu ada di laci setiap pagi.
  Nominalnya berupa pengaturan.
- Setelah tutup kas dan pembayaran penitip harian, uang di atas
  Rp20.000 diserahkan ke bendahara. Serah terimanya dicatat.
- Tutup kas dan serah terima ke bendahara oleh petugas jaga (hari ini)
  atau ketua (tanggal mana pun yang belum ditutup).
- Koreksi sebelum tutup kas oleh petugas untuk catatannya sendiri.
  Setelah tutup kas hanya oleh bendahara atau sekretaris.
- Pembayaran penitip sesuai jadwal bayar produk.

### Buku Besar

- Jurnal dibuat otomatis dari setiap transaksi.
- Laporan arus kas, utang penitip, modal, laba, dan fee petugas.
- Laporan bisa dipilih per semester untuk keperluan tutup buku.

### Usaha Sendiri

- Pembelian stok oleh bendahara: harga beli dan foto nota.
- Pencatatan biaya bahan jasa beserta foto nota.
- Perhitungan persediaan, harga pokok, dan laba kotor.

### Jadwal dan Fee

- Setiap hari jaga punya petugas utama dan pengganti. Hanya keduanya
  yang bisa mencatat pada hari itu.
- Hanya ketua dan sekretaris yang bisa menyusun dan mengubah jadwal. Perubahannya
  tercatat.
- Fee bernilai tetap per hari jaga dan dihitung setelah tutup kas
  selesai. Nominalnya berupa pengaturan.

### Pemantauan

- Bagian "Perlu dicek" untuk ketua: selisih kas, tutup kas yang
  terlewat, koreksi, dan perubahan harga.
- Pimpinan sekolah hanya melihat laporan.
- Semua data bisa diekspor.

## Scope

### In Scope

- Titipan dan usaha sendiri
- Stok, penjualan, tutup kas, dan koreksi
- Pembayaran penitip
- Buku besar otomatis dan laporan
- Jadwal jaga dan fee petugas
- Lima peran: petugas, bendahara, sekretaris, ketua, dan pimpinan
- Ekspor data

### Out of Scope

- Barcode dan struk
- Pembayaran QRIS
- Simpan pinjam anggota
- Login untuk penitip dan siswa
- Mode offline
- Pengajuan produk lewat aplikasi
- Penghitungan pembagian keuntungan. Pembagian dilakukan di luar
  aplikasi setelah tutup buku setiap semester

## Success Criteria

1. Setiap peran bisa masuk, dan petugas ditolak database saat mencoba
   membuka data yang bukan haknya.
2. Risoles masuk 20, sisa 3, harga setor Rp1.500, harga jual Rp2.000
   menghasilkan kas +34.000, utang penitip +25.500, dan pendapatan
   koperasi +8.500.
3. Utang penitip menjadi 0 setelah dibayar dan tidak bisa dibayar
   dua kali.
4. Beli 20 barang @Rp3.000 lalu jual 10 @Rp5.000 menghasilkan laba
   kotor Rp20.000 dan sisa persediaan Rp30.000.
5. Jasa print 10 lembar @Rp500 menghasilkan kas +5.000 dan pendapatan
   +5.000, tanpa perubahan stok dan tanpa utang penitip.
6. Fee sebulan sama dengan jumlah hari jaga yang selesai dikali
   nominal fee.
7. Saldo kas di laporan sama dengan hasil hitung manual.
8. Pimpinan bisa melihat laporan tetapi tidak bisa mengubah data.
