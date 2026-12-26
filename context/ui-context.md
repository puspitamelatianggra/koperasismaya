# UI Context

> Tanda `[BELUM DIPUTUSKAN: Qn]` merujuk ke Open Questions di
> `progress-tracker.md`. Jangan diisi dengan tebakan.

## Theme

Terang, bersih, dan mudah dibaca. Palet hitam, putih, biru muda, dan
kuning (ditetapkan pemilik proyek, 2026-12-26). Latar putih, panel dan
menu biru muda, teks dan tombol utama hitam. Kuning dipakai seperti
stabilo di buku kas: menandai satu angka terpenting di setiap layar
(total bayar, uang seharusnya di laci, jumlah diserahkan, laba) dan menu
yang sedang aktif. Tidak untuk hiasan. Tidak ada mode gelap.

Satu layar untuk satu tugas, dengan satu tombol utama per layar.

Design read: aplikasi pencatatan harian koperasi sekolah untuk guru di
HP, bahasa visual buku kas sekolah yang rapi dengan stabilo kuning,
dial ENERGY 1 / RHYTHM 1 / MOTION 1. Motif identitas: angka penting
ditandai stabilo kuning.

## Colors

Semua komponen memakai token ini. Tidak ada nilai hex langsung.

| Role              | CSS Variable         | Value     | Utility Tailwind |
| ----------------- | -------------------- | --------- | ---------------- |
| Page background   | `--bg-page`          | `#F5F7FA` | `bg-page`        |
| Card              | `--bg-card`          | `#FFFFFF` | `bg-card`        |
| Menu (hitam)      | `--bg-nav`           | `#111111` | `bg-nav`         |
| Panel, menu aktif | `--bg-surface`       | `#D4EBFA` | `bg-surface`     |
| Primary text      | `--text-primary`     | `#111111` | `text-ink`       |
| Muted text        | `--text-muted`       | `#4B5563` | `text-ink-muted` |
| Primary button    | `--accent-primary`   | `#111111` | `bg-primary`     |
| Highlight (stabilo) | `--accent-highlight` | `#FFD43B` | `bg-highlight`   |
| Border (hiasan)   | `--border-default`   | `#CFE0EE` | `border-line`    |
| Border isian      | `--border-input`     | `#7B8D9E` | `border-input`   |
| Error             | `--state-error`      | `#B3372F` | `text-error`     |
| Success           | `--state-success`    | `#2E7D4F` | `text-success`   |
| Warning           | `--state-warning`    | `#8A5A00` | `text-warning`   |

Kuning tidak pernah dipakai untuk teks (kontrasnya kurang di atas
putih); selalu sebagai latar di belakang teks hitam. Hijau, kuning tua,
dan merah status hanya untuk teks dan ikon status, selalu disertai teks.

Jangan menamai token warna `base`: `text-base` di Tailwind sudah berarti
ukuran huruf, dan nama itu pernah membuat teks isian berwarna putih.

## Typography

| Role      | Font                                            | Variable      |
| --------- | ----------------------------------------------- | ------------- |
| UI text   | Inter                                           | `--font-sans` |
| Code/mono | Tidak dipakai. Angka memakai Inter `tabular-nums` | —           |

Ukuran mengecil di layar sempit (memakai `clamp`), supaya teks tidak
keluar dari kotak:

| Ukuran     | HP kecil | Laptop | Utility        |
| ---------- | -------- | ------ | -------------- |
| Judul      | 20px     | 24px   | `text-title`   |
| Subjudul   | 17px     | 18px   | `text-subtitle`|
| Isi        | 15px     | 16px   | `text-body`    |
| Keterangan | 13px     | 13px   | `text-caption` |

Isian (input) tetap 16px supaya HP tidak memperbesar layar saat diketik.
Ikon mengikuti ukuran huruf di sekitarnya (`size-[1.25em]` di tombol dan
menu, `size-[1em]` di dalam teks). Teks tombol boleh pindah baris, tidak
terpotong.

## Spacing

Kelipatan 4: 8, 12, 16, 24, dan 32px. Tombol dan isian minimal
setinggi 48px.

## Border Radius

Proporsi mengikuti referensi pemilik proyek (2026-12-26): latar halaman
hampir putih `#F5F7FA`, kartu putih bersudut besar, menu hitam, panel
biru muda. Ilustrasi pada referensi tidak dipakai.

| Context                 | Class            |
| ----------------------- | ---------------- |
| Tombol, isian, menu     | `rounded-[10px]` / menu `rounded-[14px]` |
| Kartu / panel           | `rounded-[16px]` |
| Menu samping, kartu masuk | `rounded-[24px]` |
| Modal / dialog          | `rounded-[20px]` |

## Component Library

shadcn/ui di atas Tailwind CSS. Tambahkan komponen lewat CLI, jangan
menulis dari nol. Komponen awal: Button, Input, Select, Table, Dialog,
Drawer, Sidebar, Badge, dan Toast.

## Layout Patterns

- HP (petugas): satu kolom, menu bawah hitam berisi Hari ini, Barang,
  Kas, dan Akun; menu aktif berupa pil biru muda.
- Laptop (ketua, sekretaris, dan bendahara): menu samping berisi Ringkasan, Produk,
  Penitip, Kas, Buku besar, Usaha, dan Jadwal. Isi di sebelah kanan.
- Satu aplikasi untuk keduanya. Tampilan mengikuti ukuran layar dan
  menu mengikuti peran.
- "Hari ini" berisi kartu tugas, tanpa nomor: kartu hitam besar untuk
  Catat penjualan (paling sering dipakai), kartu biru muda untuk Barang
  masuk, Setor ke penitip, dan Tutup kas.
- Ringkasan dan Kas berbentuk dashboard: kotak angka di atas (satu
  kotak hitam untuk angka terpenting), lalu tab untuk memilih bagian.
  Ringkasan: "Perlu dicek" dalam tab per jenis (selisih kas, tutup kas
  terlewat, koreksi, perubahan harga) dengan jumlahnya, di atas daftar
  transaksi. Kas: tab Tutup kas, Serah terima, Riwayat tutup kas,
  Catatan & koreksi.
- Tutup kas langsung menawarkan "Serahkan ke bendahara sekarang"
  (menyala), lalu menampilkan uang ada di mana: tetap di laci dan
  diserahkan ke bendahara.
- Barang masuk: pilih produk; penitip dan harga tampil otomatis; isi
  jumlah.
- Catat penjualan: satu halaman dengan pilihan di atas, "Barang awet &
  jasa" atau "Makanan (habis hari ini)".
  - Barang awet & jasa: daftar dengan tombol kurang dan tambah, serta
    total bayar. Jasa tidak menampilkan stok. Jumlah juga bisa diketik.
  - Makanan: isi sisa per makanan; jumlah terjual langsung tampil.
    Barang rusak punya kolom sendiri.
- Tutup kas: hitungan bertingkat yang mudah diikuti: uang di laci pagi
  + uang dari penjualan − sudah disetor ke penitip = seharusnya di laci.
  Lalu uang di laci yang dihitung, selisih, dan kolom keterangan kalau ada
  selisih.

## Icons

Lucide React, hanya ikon garis (pilihan pemilik proyek). Ukuran
mengikuti huruf: `size-[1em]` di dalam teks, `size-[1.25em]` untuk tombol
dan menu.
