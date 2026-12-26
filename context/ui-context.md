# UI Context

> Tanda `[BELUM DIPUTUSKAN: Qn]` merujuk ke Open Questions di
> `progress-tracker.md`. Jangan diisi dengan tebakan.

## Theme

Dirombak 2026-12-26 atas permintaan pemilik proyek (palet boleh diganti,
huruf Plus Jakarta Sans).

Arah: **buku kas sekolah yang ditulis dengan pulpen biru.** Latar kertas
hangat, tinta biru tua untuk tombol, menu aktif, dan tautan. Kuning tetap
dipakai seperti stabilo: menandai satu angka terpenting di setiap layar
(total bayar, seharusnya di laci, jumlah diserahkan, laba). Tidak untuk
hiasan. Tidak ada mode gelap (keputusan pemilik proyek).

Satu layar untuk satu tugas, dengan satu tombol utama per layar.

Design read: aplikasi pencatatan dan pelaporan harian koperasi sekolah untuk
guru (HP) dan pengurus (laptop), bahasa visual buku kas bergaris, dial
ENERGY 1 / RHYTHM 2 / MOTION 1.

Motif identitas:
- Angka terpenting ditandai stabilo kuning (`.stabilo`).
- Baris laporan bergaya buku kas: nama di kiri, angka rata kanan,
  disambung titik-titik (`SummaryRow`), dengan tanda `+ − =` di kolom kiri
  untuk hitungan bertingkat.

## Colors

Semua komponen memakai token ini. Tidak ada nilai hex langsung. Kontras
sudah dihitung dengan rumus WCAG.

| Role                 | CSS Variable           | Value     | Utility Tailwind    | Kontras |
| -------------------- | ---------------------- | --------- | ------------------- | ------- |
| Latar halaman (kertas) | `--bg-page`          | `#F6F4EF` | `bg-page`           |         |
| Kartu                | `--bg-card`            | `#FFFFFF` | `bg-card`           |         |
| Panel, menu aktif    | `--bg-surface`         | `#E8EEF6` | `bg-surface`        |         |
| Latar "perlu dicek"  | `--bg-attention`       | `#FFF6DB` | `bg-attention`      |         |
| Teks utama           | `--text-primary`       | `#17202E` | `text-ink`          | 14.9:1 di kertas |
| Teks pendukung       | `--text-muted`         | `#555E6E` | `text-ink-muted`    | 5.6:1 di panel |
| Tinta biru (aksi)    | `--accent-primary`     | `#1F4280` | `bg-primary` / `text-primary` | putih di atasnya 9.8:1 |
| Tinta biru hover     | `--accent-primary-hover` | `#18366B` | `bg-primary-hover` |        |
| Stabilo              | `--accent-highlight`   | `#FFD43B` | `bg-highlight`      | teks hitam 11.5:1 |
| Garis hiasan         | `--border-default`     | `#E3DED3` | `border-line`       |         |
| Titik-titik laporan  | `--border-leader`      | `#C4BEB1` | `border-leader`     |         |
| Garis isian          | `--border-input`       | `#868B95` | `border-input`      | 3.4:1 (batas kontrol) |
| Galat                | `--state-error`        | `#B42318` | `text-error`        | 6.0:1 |
| Berhasil             | `--state-success`      | `#1E7A47` | `text-success`      | 4.9:1 |
| Peringatan           | `--state-warning`      | `#8A5300` | `text-warning`      | 5.8:1 |

Palet inti: tinta biru dan kertas. Aksen: stabilo kuning. Hijau, cokelat
kuning, dan merah hanya untuk status, selalu dengan ikon dan kalimat
(`StatusText`).

Kuning tidak pernah dipakai untuk teks; selalu sebagai latar di belakang
teks hitam.

Jangan menamai token warna `base`: `text-base` di Tailwind sudah berarti
ukuran huruf.

## Typography

| Role      | Font                       | Variable      |
| --------- | -------------------------- | ------------- |
| UI text   | Plus Jakarta Sans Variable | `--font-sans` |

Alasan: huruf yang dirancang untuk identitas Jakarta, terasa hangat dan
lokal, dan punya angka tabular (`tnum`) sehingga kolom rupiah tetap rata.
Angka uang selalu `tabular-nums`.

Skala: isi 16px, rasio sekitar 1.25, dirapatkan di HP dengan `clamp`.

| Ukuran              | HP   | Laptop | Utility         | Berat |
| ------------------- | ---- | ------ | --------------- | ----- |
| Angka utama (1/layar) | 30px | 40px | `text-display`  | 800 |
| Judul halaman (h1)  | 24px | 30px   | `text-title`    | 800 |
| Angka pendukung     | 20px | 24px   | `text-figure`   | 700 |
| Judul bagian (h2)   | 18px | 20px   | `text-subtitle` | 700 |
| Isi, judul kartu (h3) | 16px | 16px | `text-body`     | 400 / 700 |
| Keterangan, label   | 14px | 14px   | `text-caption`  | 400 / 600 |

Menu bawah HP memakai 12px tebal karena ruangnya sempit. Isian tetap 16px
supaya HP tidak memperbesar layar. Hierarki dibentuk dari ukuran, berat,
dan warna sekaligus, bukan ukuran saja.

## Spacing

Kelipatan 4: 8, 12, 16, 20, 24, 32, dan 40px. Jarak antarbagian halaman
32–40px, di dalam kartu 16px (HP) dan 20px (laptop). Tombol dan isian
minimal setinggi 48px; tombol menu dan tab minimal 44px.

## Border Radius

| Context               | Class            |
| --------------------- | ---------------- |
| Tombol, isian, menu   | `rounded-[10px]` |
| Kartu, daftar, panel  | `rounded-[14px]` |
| Dialog                | `rounded-[20px]` (HP: hanya sudut atas) |

Bayangan hanya untuk lapisan yang melayang di atas halaman: dialog dan
bilah total yang menempel di HP. Kartu tidak memakai bayangan.

## Component Library

shadcn/ui di atas Tailwind CSS. Komponen proyek di `src/components/`:

- `Page`, `Section`: kerangka halaman (judul, keterangan, aksi) dan bagian h2.
  `width="narrow"` (672px) untuk tugas harian dan formulir, `wide` (1024px)
  untuk laporan dan daftar.
- `Card`, `RowList`: kartu putih bergaris dan daftar baris.
- `SummaryList`, `SummaryRow`, `SummaryGroup`: baris laporan bergaya buku kas.
- `StatTile`: kotak angka; `primary` = angka utama dengan stabilo.
- `StateMessage`: keadaan memuat, kosong, dan galat (dengan "Coba lagi").
- `StatusText`, `DayClosedStatus`: status dengan ikon dan kalimat.
- `Tabs`: sampai tiga tab selalu tampil penuh; lebih dari tiga bisa digeser.
- `TaskCard`: kartu tugas di Hari ini.

Fokus keyboard: satu garis biru 2px di semua kontrol (`:focus-visible` di
`index.css`). Ada tautan "Lewati ke isi halaman".

## Layout Patterns

- Satu aplikasi untuk semua layar. Isi halaman memakai *container query*
  (`@container` di `<main>`), jadi tata letak mengikuti lebar isi, bukan
  lebar layar.
- HP (< 768px): bilah nama di atas, menu bawah putih paling banyak lima
  tombol. Kalau menu lebih dari lima (ketua, sekretaris, bendahara), empat
  yang paling sering dibuka tampil dan sisanya ada di "Lainnya" (lembar
  dari bawah). Menu aktif: ikon dalam pil biru muda dan label tebal biru.
- Laptop (≥ 768px): menu samping putih berisi semua menu, tanggal hari ini,
  dan nama pengguna. Isi di kanan.
- Dialog di HP muncul sebagai lembar dari bawah selebar layar; di laptop
  sebagai kotak di tengah.
- "Hari ini": tanggal sebagai keterangan judul, status jaga, lalu kartu
  tugas dalam satu kolom urut hari: Catat penjualan (kartu biru besar,
  paling sering dipakai), Barang masuk, Setor ke penitip, Tutup kas.
- Ringkasan (ketua): urutan mengikuti pertanyaan ketua.
  1. Ada yang bermasalah? Kotak kuning "N hal perlu dicek" dengan tombol per
     jenis, atau satu baris "Tidak ada yang perlu dicek".
  2. Penjualan hari ini (angka utama) dan penjualan bulan ini.
  3. "Uang ada di mana": di laci, menunggu diterima bendahara, di kas
     bendahara, dan utang ke penitip (bukan milik koperasi).
  4. "Perlu dicek" dalam tab per jenis, lalu lima transaksi terbaru
     (sisanya dibuka dengan tombol).
- Kas: uang di laci sekarang (angka besar) di samping ringkasan pendukung,
  lalu tab Tutup kas, Serah terima, Riwayat tutup kas, Catatan & koreksi.
- Tutup kas: kartu "Seharusnya di laci" dengan hitungan `+ − =`, kartu
  "Hitung uang di laci" dengan status cocok/selisih, pilihan "Serahkan ke
  bendahara sekarang", lalu tombol.
- Catat penjualan: dua pilihan di atas, "Barang awet & jasa" dan "Makanan
  (habis hari ini)". Barang awet: daftar dengan tombol kurang/tambah; baris
  yang dipilih berlatar biru muda; total bayar menempel di atas menu bawah
  (HP). Makanan: isi sisa dan rusak per makanan; terjual langsung tampil.
- Buku besar: tab Laporan, Saldo & jurnal, Ekspor data. Ditulis untuk
  pembaca yang bukan akuntan (permintaan pemilik proyek, 2026-12-26).
  - Laporan: pilihan semester, panduan "Cara membaca laporan ini" (bisa
    dibuka-tutup), tiga angka kunci (laba atau rugi, uang kas akhir, laba
    yang belum dibagi), lalu tabel laporan keuangan (`ReportTable`):
    Laba rugi (Pendapatan "menambah laba", Beban "mengurangi laba",
    subtotal, total bergaris ganda), Arus kas (kolom Masuk dan Keluar, lalu
    awal + masuk − keluar = akhir), Neraca (harta = utang + modal, dengan
    status "Seimbang"), Utang ke penitip, Fee petugas.
  - Angka minus tidak dibiarkan tanpa kata: laba negatif ditulis "Rugi".
  - Saldo akun: tabel per kelompok dengan arti kelompoknya dan totalnya.
  - Jurnal: kolom "Bertambah" dan "Berkurang" (bukan Debit/Kredit), jenis
    akun di bawah namanya, dan satu kalimat "Uang di kas bertambah/berkurang/
    pindah tempat". Tampilan Debit/Kredit tetap bisa dipilih. Terjemahannya
    mengikuti aturan saldo di view `account_balances`.
- Tabel (Produk, Penitip): kolom yang kurang penting disembunyikan di layar
  sempit dan isinya pindah ke baris keterangan di bawah nama.

## Icons

Lucide React, hanya ikon garis (pilihan pemilik proyek). Ukuran mengikuti
huruf: `size-[1em]` di dalam teks, `size-[1.25em]` untuk tombol dan menu.
Ikon selalu `aria-hidden` dan disertai teks. Panah kanan hanya di kartu
tugas, sebagai tanda kartu membuka halaman lain.
