# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Mode bangun terus. Unit 1 diuji penuh; unit 2 dan seterusnya
  menunggu uji bersama di akhir.

## Current Goal

- Semua unit sudah dibangun. Berikutnya: pemilik proyek menjalankan
  migrasi dan menguji semuanya (lihat "Langkah untuk Pemilik Proyek"). (Uji coba satu minggu menunggu uji bersama unit 1–13.)

## Completed

Kode selesai dan tersimpan di Git. Migrasi unit 2 ke atas belum
dijalankan di Supabase dan belum dicoba pemilik proyek (lihat
"Langkah untuk pemilik proyek" di bawah).

- Unit 2: data penitip. Tabel `consignors` + `consignor_history`,
  halaman Penitip, uji `consignors.test.ts`.
- Unit 3: produk dan SKU. Tabel `products` + `product_price_history`,
  view `consignor_names`, halaman Produk, uji `products.test.ts`.
- Unit 4: jadwal jaga. Tabel `shifts` + `shift_history`, fungsi
  `school_today`, `is_on_shift`, `require_on_shift`, view
  `staff_directory`, halaman Jadwal, uji `shifts.test.ts`.
- Unit 5: barang masuk titipan. Tabel `stock_batches` + `stock_movements`,
  fungsi `record_consignment_receipt`, view `product_stock`, halaman
  Hari ini dan Barang, uji `stock.test.ts`.
- Unit 6: mesin jurnal dan modal awal. Tabel `accounts`,
  `journal_entries`, `journal_lines`; fungsi `post_journal`,
  `reverse_journal`, `record_capital`; view `account_balances`; halaman
  Buku besar; uji `journal.test.ts` dan `tests/sql/journal_rules.sql`.
- Unit 7: catat penjualan barang awet dan jasa. Tabel `sales` +
  `sale_lines`; fungsi `sale_add_item`, `sale_finish`, `record_sale`;
  halaman Catat penjualan (`/jual`, dari Hari ini); uji `sales.test.ts`.
- Unit 8: hitung sisa makanan. Tabel `leftover_counts` +
  `leftover_count_lines`; fungsi `stock_remove_fifo`,
  `record_leftover_count`; halaman Hitung sisa (`/hitung-sisa`); uji
  `leftover.test.ts`.
- Unit 9: barang hilang, pengembalian, cek stok fisik. Fungsi
  `stock_write_off`, `record_stock_out`, `record_stock_count`; tombol
  Barang keluar dan Cek stok fisik di halaman Barang; uji
  `stock_adjustments.test.ts`.
- Unit 10: tutup kas, selisih, dan koreksi. Tabel `settings`,
  `cash_closings`, `cash_closing_differences`,
  `cash_difference_resolutions`, `sale_voids`, `receipt_voids`; view
  `cash_closing_status`; fungsi `close_cash`, `cash_closing_preview`,
  `fill_drawer`, `resolve_cash_difference`, `void_sale`, `void_receipt`,
  `recalculate_closing`; halaman Kas; pengaturan di halaman Akun; uji
  `corrections.test.ts` dan `cash_closing.test.ts` (opsional,
  `TEST_CLOSE_TODAY=1`).
- Unit 11: bayar penitip. Tabel `consignor_payments`; view
  `consignor_obligations`; fungsi `consignor_outstanding`,
  `list_consignor_payables`, `pay_consignor`; bucket Storage `receipts`;
  halaman Bayar penitip harian (`/bayar-penitip`) dan bagian Utang ke
  penitip di halaman Penitip; uji `consignor_payments.test.ts`.
- Unit 12: serah terima ke bendahara. Tabel `cash_handovers`; fungsi
  `handover_preview`, `record_handover`, `confirm_handover`; bagian
  Serah terima di halaman Kas; uji di `cash_closing.test.ts`.
- Unit 13: ekspor data. Zip berisi CSV per tabel dari halaman Buku
  besar (`src/features/buku-besar/export.ts`, daftar tabel di
  `exportTables.ts`); uji `export.test.ts` memastikan setiap tabel
  migrasi ikut diekspor.
- Unit 14: usaha sendiri. Tabel `stock_purchases`, `service_expenses`;
  fungsi `record_stock_purchase`, `record_service_expense`,
  `business_summary`; halaman Usaha; uji `business.test.ts`.
- Unit 15: fee petugas. Pengaturan `shift_fee`; tabel `shift_fees`,
  `fee_payments`; trigger fee saat tutup kas; fungsi `fee_summary`,
  `pay_shift_fees`; bagian Fee petugas di halaman Jadwal dan Akun; uji
  `fees.test.ts` dan `tests/sql/fee_rules.sql`.
- Unit 16: buku besar dan laporan. Fungsi `ledger_report` (arus kas,
  laba rugi, posisi, utang per penitip, fee) per rentang tanggal;
  pilihan semester di halaman Buku besar; uji `reports.test.ts`.
- Unit 17: ringkasan ketua. Fungsi `needs_attention`; halaman Ringkasan
  dengan angka hari ini, "Perlu dicek", lalu transaksi terbaru; uji
  `attention.test.ts`.

- Unit 1: fondasi dan login (2026-12-23). Repo private:
  github.com/puspitamelatianggra/koperasismaya.
  - Vite + React + TS strict, Tailwind dengan token warna, Inter,
    shadcn (Button, Input, Toast), React Router, koneksi Supabase.
  - Migrasi `profiles` dan `user_roles` + RLS; peran rangkap dijaga
    database.
  - Halaman masuk, menu per peran (HP menu bawah, laptop menu samping),
    halaman Akun, pesan saat server tidak bisa dihubungi.
  - `npm test` lolos 6/6; dicoba pemilik proyek di HP dan laptop.
  - Netlify belum dihubungkan; disiapkan sebelum uji coba satu minggu.
  - `supabase/setup/` dijalankan di SQL Editor dengan peran `postgres`,
    bukan `authenticated`. `beri-peran.sql` berisi email asli dan tidak
    masuk Git; contohnya ada di `beri-peran.contoh.sql`.

## In Progress

- Mode bangun terus (lihat `ai-workflow-rules.md`). Unit berikutnya
  dikerjakan tanpa menunggu uji pemilik proyek.

## Next Up

Kerjakan berurutan.

| #  | Unit                          | Selesai kalau                                                                                                                     | Menunggu |
| -- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------- |
| #  | Unit | Batas sistem | Membangun | Selesai kalau | Menunggu |
| -- | ---- | ------------ | --------- | ------------- | -------- |
| 1  | Fondasi dan login | `akun`, `lib`, `components` | Vite + React + TS strict, Tailwind + token warna, Inter, shadcn (Button, Input, Toast), React Router, koneksi Supabase, tabel profil dan peran + RLS, halaman masuk, kerangka menu per peran (HP: menu bawah, laptop: menu samping), Vitest, Netlify + `_redirects`, pesan saat Supabase dijeda | Aplikasi terbuka di HP; setiap peran bisa masuk dan melihat menunya; petugas ditolak database saat membuka data ketua | Proyek Supabase, akun Netlify, akun uji per peran |
| 2  | Data penitip | `titipan` | Tabel `consignor` + RLS, daftar dan form penitip (Table, Dialog) | Ketua dan sekretaris menambah dan mengubah penitip; petugas ditolak | 1 |
| 3  | Produk dan SKU | `produk` | Tabel produk dengan `owner_type` dan jenis, SKU otomatis per jenis yang tidak berubah, data titipan (penitip, `consign_price`, jadwal bayar), log perubahan harga (Select, Badge) | Produk titipan, milik koperasi, dan jasa bisa didaftarkan; SKU muncul otomatis; perubahan harga tercatat; petugas ditolak | 2 |
| 4  | Jadwal jaga | `akun` | Tabel `shift` (utama dan pengganti), hanya ketua dan sekretaris yang mengubah, riwayat perubahan, fungsi database `is_on_shift` | Ketua atau sekretaris mengisi petugas utama dan pengganti; perubahan jadwal tercatat; peran lain ditolak | 1 |
| 5  | Barang masuk titipan | `stok` | `stock_batch` dan pergerakan stok, stok tidak bisa minus atau diketik langsung, hanya petugas terjadwal, penitip dan harga terisi otomatis, tugas pertama di "Hari ini". Barang koperasi menyusul di unit 14 | Memasukkan 20 risoles menambah stok 20; dua batch dengan harga berbeda tersimpan pada satu SKU; perubahan stok punya nama dan waktu; guru tidak terjadwal ditolak database | 3, 4 |
| 6  | Mesin jurnal dan modal awal | `buku-besar` | Daftar akun, `journal_entry` dan barisnya, cek seimbang, tidak bisa diubah atau dihapus, fungsi posting bersama, form modal awal, daftar jurnal | Jurnal tidak seimbang ditolak; jurnal tidak bisa diubah atau dihapus; modal awal tercatat dan tampil | 1 |
| 7  | Catat penjualan barang awet dan jasa | `penjualan` | Fungsi jual yang menyimpan penjualan dan jurnal bersamaan, batch terlama dulu, bagian penitip jadi utang, layar tombol kurang/tambah dan total bayar | Jasa print 10 @500 menghasilkan kas +5.000 dan pendapatan +5.000 tanpa mengubah stok; batch lama terjual dulu; stok tidak bisa minus | 5, 6 |
| 8  | Hitung sisa makanan | `penjualan` | Layar isi sisa dan rusak per makanan, jumlah terjual tampil langsung, sisa dan rusak kembali ke penitip | Masuk 20, sisa 3 menghasilkan kas +34.000, utang penitip +25.500, pendapatan +8.500 | 7 |
| 9  | Barang hilang, pengembalian, cek stok fisik | `stok` | Titipan hilang: penitip tetap dibayar harga setor, nilainya jadi beban koperasi; cek fisik mingguan barang awet; penyesuaian wajib beralasan | Penyesuaian stok punya nama, alasan, dan jurnal yang benar; stok tetap tidak bisa minus | 5, 6 |
| 10 | Tutup kas, selisih, dan koreksi | `kas` | Tabel pengaturan (uang kembalian Rp20.000), jumlah seharusnya, uang di laci, selisih + keterangan, status "belum selesai", baris koreksi, selisih dihitung ulang | Selisih benar dengan uang awal Rp20.000; selisih punya keterangan; petugas mengoreksi catatannya sebelum tutup; setelah ditutup petugas ditolak, bendahara dan sekretaris bisa | 7, 8 |
| 11 | Bayar penitip | `titipan` | Bayar harian oleh petugas (makanan) dan mingguan oleh bendahara (barang awet), jurnal utang ke kas, foto bukti bayar di Supabase Storage | Utang penitip menjadi 0 setelah dibayar; tidak bisa dibayar dua kali; bukti bayar tersimpan | 6, 10 |
| 12 | Serah terima ke bendahara | `kas` | Jumlah serah terima = uang di laci − uang kembalian − bayar penitip harian, konfirmasi bendahara, jurnal kas laci ke kas bendahara | Serah terima tercatat dengan nama dan waktu; uang di laci kembali Rp20.000 | 10, 11 |
| 13 | Ekspor data | `buku-besar` | Unduh semua tabel untuk backup mingguan | Bendahara bisa mengunduh semua data | 2–12 |
| —  | Uji coba satu minggu | — | — | 2–3 petugas, tetap mencatat di buku; angka sama 5 hari sekolah berturut-turut; petugas tutup kas tanpa bantuan ketua | 1–13 |
| 14 | Usaha sendiri | `usaha` | Barang masuk koperasi oleh bendahara dengan harga beli dan foto nota, harga pokok saat barang koperasi terjual (migrasi baru), biaya bahan jasa | Beli 20 @3.000, jual 10 @5.000 menghasilkan laba kotor 20.000 dan sisa persediaan 30.000; biaya bahan jasa tercatat | 5, 6, 7, 11 |
| 15 | Fee petugas | `akun` | Nominal fee di pengaturan, hitungan dari hari jaga yang sudah tutup kas, pembayaran fee oleh bendahara dengan jurnal | Fee sebulan = hari jaga selesai × nominal | 4, 10 |
| 16 | Buku besar dan laporan | `buku-besar` | Laporan arus kas, utang penitip, modal, laba, dan fee; pilihan semester; pimpinan hanya melihat | Saldo kas sama dengan hitung manual; laporan bisa dipilih per semester; pimpinan bisa melihat tetapi tidak mengubah | 14, 15 |
| 17 | Ringkasan ketua | `buku-besar`, `akun` | Bagian "Perlu dicek" di atas daftar transaksi | Selisih kas, tutup kas terlewat, koreksi, dan perubahan harga muncul di "Perlu dicek" | 3, 4, 10 |

## Open Questions

### Dijawab pemilik proyek

- Q14: ekspor data ditaruh di `src/features/buku-besar/` (sudah dibangun
  di unit 13). Pindahkan kalau pemilik proyek ingin folder lain.


### Dibahas dengan pimpinan sekolah

Tidak menghambat pembangunan. Nominal dibuat sebagai pengaturan.

- Potongan koperasi untuk barang titipan
- Nominal fee per hari jaga
- Sumber dan jumlah modal awal
- Jenis usaha sendiri
- Penanggung selisih kas
- Persentase pembagian keuntungan dan siapa yang disebut anggota
- Status ATK menurut PP 17/2010 Pasal 181

## Architecture Decisions

### Ditetapkan pemilik proyek

- Titipan dan usaha sendiri masuk versi pertama.
- Buku besar ada sejak awal, karena ini usaha bersama.
- Barcode, struk, QRIS, dan simpan pinjam ditunda.
- Petugas memakai HP.
- Produk baru dan harga hanya diatur oleh ketua dan sekretaris.
- Fee petugas tetap per hari jaga.
- Bendahara dipegang orang lain, bukan ketua.
- Tampilan bersih dan sederhana seperti Notion: hitam, putih, abu-abu.
- Hosting memakai Netlify, karena akunnya sudah ada.
- Titipan dan usaha sendiri memakai daftar produk dan stok yang sama,
  dibedakan oleh label pemilik.
- Jenis produk jasa tersedia sejak unit 2.
- Q1: tanpa mode offline, karena internet sekolah stabil.
- Q2: produk baru disampaikan lisan, lalu dimasukkan ketua atau
  sekretaris.
- Q3: harga baru berlaku setelah stok lama habis.
- Q4: titipan rusak dikembalikan ke penitip; barang hilang ditanggung
  koperasi; makanan harian yang tersisa dibawa pulang penitip.
- Q5: uang kembalian Rp20.000 tetap di laci; sisanya diserahkan ke
  bendahara setiap hari.
- Q6: selisih kas diberi keterangan dan dikoreksi kalau salah input.
- Q7: peran rangkap hanya untuk ketua, sekretaris, dan bendahara.
- Q8: yang mencatat hanya petugas terjadwal dan pengganti; jadwal hanya
  bisa diubah ketua dan sekretaris. Karena itu unit jadwal dikerjakan sebelum stok.
- Q9: pembagian keuntungan di luar aplikasi, setelah tutup buku setiap
  semester.
- Q11 dan Q12: mengikuti usulan standar kode, alat, dan folder.
- Q13: sekretaris mengatur jadwal, produk, dan harga, melihat laporan,
  dan mengoreksi catatan uang.
- Q15 (2026-12-23): data penitip berisi nama, HP/WhatsApp, asal
  (guru/staf/luar), rekening atau e-wallet, dan catatan. Penitip berhenti
  ditandai tidak aktif. Ketua, sekretaris, dan bendahara bisa menambah
  dan mengubah.
- Q16 (2026-12-23): tidak memakai proyek Supabase terpisah untuk uji.
  Selama pembangunan, uji berjalan di proyek yang sama. Sebelum data
  asli diisi (sebelum uji coba satu minggu), database dikosongkan dan
  migrasi dijalankan ulang. Setelah data asli masuk, `npm test` tidak
  dijalankan ke proyek ini lagi.

### Usulan dari diskusi, belum dikonfirmasi satu per satu

- **Supabase:** data saling terhubung dan tidak perlu mengelola server.
- **shadcn/ui:** kode komponennya ada di proyek dan mudah diubah AI.
- **Hitungan uang di database:** satu sumber angka yang tidak bisa
  dilewati dari layar.
- **Koreksi tanpa hapus:** perubahan uang selalu bisa ditelusuri.
- **Mesin jurnal sebelum penjualan:** setiap transaksi langsung masuk
  buku besar.
- **Dua cara catat penjualan:** makanan dari sisa, barang awet per
  pembelian, agar ringan untuk guru.
- **Jadwal bayar penitip:** makanan harian dan barang awet mingguan;
  belum disepakati dengan guru.
- **Login penitip dan siswa ditunda.**
- **SKU tetap saat harga berubah:** harga disimpan per batch, supaya
  daftar produk tidak penuh dengan barang kembar.
- **Batas akses uang sekretaris:** "mengubah uang" diartikan sebagai
  membuat koreksi berjejak. Pembayaran dan belanja tetap di bendahara.
- **Warna status:** hijau, kuning, dan merah hanya untuk teks dan ikon
  status, karena selisih uang harus mudah terlihat.

## Keputusan Pemilik Proyek (2026-12-26)

- Tutup kas dan serah terima oleh petugas terjadwal (hari ini) atau
  ketua (tanggal mana pun yang belum ditutup), supaya tugas ketua tidak
  menumpuk. Petugas terjadwal tetap satu-satunya yang mencatat,
  kapan saja pada hari jaganya (termasuk malam hari). Fee hari jaga untuk
  petugas utama di jadwal tanggal itu. Migrasi
  `20261226000001_closing_by_ketua.sql`.
- Jadwal setor ke penitip ditambah dua mingguan dan bulanan. Tutup kas
  langsung bisa menyerahkan uang di atas uang kembalian ke bendahara.
  Kas dan Ringkasan jadi dashboard. Migrasi
  `20261226000002_closing_preview_breakdown.sql` dan
  `20261226000003_dashboard_and_handover.sql` sudah dijalankan.
- Pengaturan "Wajib terjadwal" sempat dibuat lalu dibatalkan sebelum
  dijalankan.
- Migrasi itu sudah dijalankan dan semua data uji sudah dihapus
  (2026-12-26). Database kosong kecuali akun guru dan pengaturan.

## Rombak Tampilan (2026-12-26)

Atas permintaan pemilik proyek: semua tampilan dirombak tanpa mengubah alur
kerja, hitungan uang, atau panggilan database. Rinciannya di `ui-context.md`.

- Palet baru "buku kas pulpen biru" (kertas, tinta biru, stabilo kuning),
  huruf Plus Jakarta Sans menggantikan Inter, skala huruf baru.
- Menu bawah HP paling banyak lima tombol plus "Lainnya"; menu samping
  laptop putih.
- Komponen bersama baru: `Page`, `Section`, `Card`, `SummaryList`,
  `StateMessage`, `StatusText`. `PageHeader` dihapus.
- Ringkasan, Kas, Tutup kas, dan Buku besar disusun ulang sebagai laporan
  (angka utama, lalu rincian bergaya buku kas). Buku besar memakai tab.
- Perbaikan perilaku tampilan: galat tutup kas (misalnya keterangan selisih
  belum diisi) sekarang tampil di bawah form; sebelumnya seluruh form hilang.
- Dicek di Edge pada lebar 360, 768, dan 1280px dengan akun petugas dan
  ketua: tidak ada luapan horizontal dan tidak ada galat konsol.
- Buku besar dibuat mudah dibaca orang awam: tabel laporan keuangan
  (`ReportTable`), jurnal Bertambah/Berkurang dengan pilihan Debit/Kredit,
  panduan cara membaca. `listJournal` kini juga membaca `account_type`
  setiap akun (hanya baca, tanpa migrasi).
- Catatan: `npm test` sempat dijalankan dalam sesi ini dan menulis baris
  "UJI ..." ke database. Jalankan lagi `supabase/setup/hapus-data-uji.sql`
  sebelum data asli diisi.

## Keputusan Sementara (perlu ditinjau pemilik proyek)

Dibuat AI selama mode bangun terus karena belum diatur di file konteks.

- Unit 3: jenis produk Makanan (MKN), Minuman (MNM), ATK (ATK), Jasa
  (JSA). Barang awet lain dimasukkan ke ATK.
- Unit 3: makanan dicatat lewat hitung sisa; minuman, ATK, dan jasa
  per pembelian.
- Unit 3: jadwal bayar titipan diusulkan otomatis (makanan harian,
  lainnya mingguan) dan bisa diganti.
- Unit 3: harga setor tidak boleh melebihi harga jual.
- Unit 3: jenis, pemilik, dan penitip produk tidak bisa diubah setelah
  disimpan; produk berhenti ditandai tidak aktif.
- Unit 3: semua guru bisa melihat produk dan nama penitip. Nomor HP dan
  rekening penitip hanya untuk ketua, sekretaris, dan bendahara.
- Unit 4: pengganti boleh kosong. Minggu sekolah Senin–Sabtu. Jadwal
  boleh dihapus ketua atau sekretaris dan penghapusannya tercatat.
- Unit 4: semua guru bisa melihat jadwal dan nama guru lain.
- Unit 4: "hari ini" memakai tanggal WIB.
- Unit 5: barang masuk titipan hanya oleh petugas terjadwal hari itu,
  termasuk kalau ketua sendiri yang menerima barang.
- Unit 5: satu catatan barang masuk paling banyak 10.000 barang, untuk
  mencegah salah ketik.
- Unit 5: salah ketik barang masuk diperbaiki lewat koreksi (unit 10)
  atau penyesuaian stok (unit 9), bukan dihapus.
- Unit 6: daftar akun: Kas laci, Kas bendahara, Persediaan barang
  koperasi, Utang penitip, Utang fee petugas, Modal, Pendapatan titipan,
  Penjualan barang koperasi, Pendapatan jasa, Selisih kas lebih, Harga
  pokok penjualan, Beban fee petugas, Beban bahan jasa, Beban barang
  titipan hilang, Beban barang koperasi rusak/hilang, Selisih kas kurang.
- Unit 6: modal dicatat bendahara dan masuk ke kas bendahara.
- Unit 6: buku besar dilihat ketua, sekretaris, bendahara, dan pimpinan.
  Petugas tidak melihat buku besar.
- Unit 7: petugas melihat semua penjualan hari ini dan catatannya
  sendiri; pengelola dan pimpinan melihat semua.
- Unit 7: jalur barang milik koperasi (harga pokok dari harga beli
  batch) sudah ada di `sale_add_item`, diuji di unit 14.
- Unit 7: halaman Catat penjualan dibuka dari Hari ini, bukan menu.
- Unit 8: hitung sisa bisa dilakukan lebih dari sekali sehari (kalau
  makanan datang lagi setelah dihitung). Sisa wajib diisi, tulis 0 kalau
  habis.
- Unit 8: makanan milik koperasi: sisa tetap di stok, rusak menjadi
  beban koperasi sebesar harga beli.
- Unit 9: barang keluar dan cek fisik dicatat petugas terjadwal.
- Unit 9: cek fisik yang lebih dari catatan ditambahkan ke batch
  terbaru.
- Unit 10: uang seharusnya di laci = saldo akun Kas laci. Bendahara
  mengisi uang kembalian awal lewat "Isi uang kembalian laci" (dari kas
  bendahara), supaya buku sama dengan laci.
- Unit 10: selisih dibukukan ke Selisih kas kurang/lebih. Penanggung
  selisih belum diputuskan (dibahas dengan pimpinan).
- Unit 10: selisih "selesai" kalau 0 setelah koreksi, atau ditandai
  selesai dengan penjelasan oleh bendahara, sekretaris, atau ketua.
- Unit 10: koreksi = membatalkan penjualan (stok kembali, jurnal
  dibalik) atau barang masuk yang belum tersentuh. Hitung sisa yang
  salah dikoreksi dengan membatalkan penjualannya lalu menghitung ulang.
- Unit 10: setelah tutup kas, pencatatan hari itu ditolak. Hari lalu
  yang lupa ditutup hanya bisa dikoreksi bendahara atau sekretaris.
- Unit 10: hanya ketua yang mengubah nominal pengaturan.
- Unit 11: satu pembayaran = seluruh sisa utang penitip untuk jadwal
  itu. Tidak ada bayar sebagian.
- Unit 11: pembayaran harian boleh sebelum atau sesudah tutup kas,
  oleh petugas terjadwal hari itu. Foto bukti bayar opsional.
- Unit 11: koreksi pembayaran penitip belum ada (perlu unit tambahan
  kalau dibutuhkan).
- Unit 12: serah terima dicatat petugas setelah tutup kas; uang baru
  masuk kas bendahara di buku saat bendahara menekan "Sudah diterima".
  Kalau jumlah yang diterima berbeda, belum ada alurnya (dibahas dulu).
- Unit 13: ekspor oleh ketua, sekretaris, dan bendahara. Foto nota dan
  bukti bayar tidak ikut di zip. Tanggal ekspor terakhir disimpan di
  perangkat, bukan di database.
- Unit 14: belanja stok dan biaya bahan jasa dicatat bendahara dari kas
  bendahara. Foto nota opsional. Belanja yang salah belum bisa
  dibatalkan (perlu unit tambahan kalau dibutuhkan).
- Unit 14: harga jual barang koperasi diambil dari harga produk saat
  belanja dan disalin ke batch.
- Unit 15: nominal fee awal Rp0 sampai ketua mengisinya. Fee hari itu
  untuk petugas utama di jadwal tanggal itu, sebesar nominal saat ketua
  menutup kas. Bendahara membayar seluruh sisa fee per petugas.
- Unit 16: semester Ganjil = Juli–Desember, Genap = Januari–Juni.
  Laporan menampilkan 4 semester terakhir.
- Unit 16: arus kas tidak menghitung perpindahan antar kas (isi laci,
  serah terima). "Laba yang belum dibagi" = semua laba sampai akhir
  periode; pembagian dilakukan di luar aplikasi (Q9).
- Unit 17: "Perlu dicek" menampilkan 14 hari terakhir untuk koreksi,
  perubahan harga, dan tutup kas terlewat; selisih kas tampil sampai
  selesai. Belum ada tombol "sudah dilihat".
- Unit 17: Ringkasan juga terbuka untuk sekretaris dan bendahara.

## Langkah untuk Pemilik Proyek (dikerjakan sekaligus di akhir)

Status 2026-12-26: migrasi unit 2–17 sudah dijalankan. `npm test`:
semua uji lolos kecuali yang dilewati karena belum ada akun bendahara
dan pimpinan, serta uji tutup kas (`TEST_CLOSE_TODAY=1`).

1. Jalankan migrasi di SQL Editor dengan peran `postgres`. Cara mudah:
   `bash scripts/gabung-migrasi.sh <file-pertama-yang-belum>` lalu
   tempel isi `supabase/setup/jalankan-migrasi.sql`.
   Catatan 2026-12-23: tabel `consignors` belum ada di proyek, walaupun
   migrasi unit 2 sudah dicoba dijalankan.
2. Akun uji bendahara (dan opsional pimpinan) di `.env.test.local`. Mulai unit 6, uji uang
   bendahara (modal, bayar mingguan, belanja, fee) dilewati tanpa akun ini.
3. Jalankan `supabase/tests/sql/journal_rules.sql` (harus tiga baris
   LOLOS) dan `supabase/tests/sql/fee_rules.sql` (harus LOLOS) di SQL
   Editor.
4. `npm test` lolos, lalu coba setiap unit di HP dan laptop.

## Session Notes

- 2026-12-22: daftar unit diganti menjadi 17 unit atas persetujuan
  pemilik proyek.
- Uji otomatis berjalan ke proyek Supabase sungguhan dengan akun uji
  (tanpa Docker). Akun uji dan passwordnya disimpan di
  `.env.test.local`, tidak masuk Git.
- Uji otomatis menulis baris "UJI ..." ke database. Lihat Q16: database
  dikosongkan sebelum uji coba satu minggu.
- Menu per peran adalah tebakan dari `ui-context.md`; pengamanan tetap
  di RLS. Bisa disesuaikan kalau pemilik proyek ingin menu lain.
- Daftar produk titipan yang ada sekarang belum diterima. Diperlukan
  untuk mengisi data awal sebelum uji coba.
