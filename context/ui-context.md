# UI Context

> Tanda `[BELUM DIPUTUSKAN: Qn]` merujuk ke Open Questions di
> `progress-tracker.md`. Jangan diisi dengan tebakan.

## Theme

Terang, bersih, sederhana, dan mudah dibaca, dengan kesan seperti
Notion: latar putih, garis tipis sebagai pengganti bayangan, dan
sedikit warna. Teks dan tombol lebih besar daripada Notion karena
petugas memakai HP sambil melayani. Palet hitam, putih, dan abu-abu.
Tidak ada mode gelap.

Acuan: https://httpster.net/website/amie/ — ruang kosong yang lega, teks
hitam di atas putih, tombol utama hitam, panel abu-abu muda, dan garis
tipis. Ambil kesannya saja, jangan menyalin logo atau gambarnya.

Satu layar untuk satu tugas, dengan satu tombol utama per layar.

## Colors

Semua komponen memakai token ini. Tidak ada nilai hex langsung.

| Role            | CSS Variable       | Value                     |
| --------------- | ------------------ | ------------------------- |
| Page background | `--bg-base`        | `#FFFFFF`                 |
| Surface         | `--bg-surface`     | `#F5F5F5`                 |
| Primary text    | `--text-primary`   | `#171717`                 |
| Muted text      | `--text-muted`     | `#6B6B6B`                 |
| Primary accent  | `--accent-primary` | `#171717`                 |
| Border          | `--border-default` | `#E5E5E5`                 |
| Error           | `--state-error`    | `#B3372F`                 |
| Success         | `--state-success`  | `#2E7D4F`                 |
| Warning         | `--state-warning`  | `#8A5A00`                 |

Arti warna: hijau berarti cocok, kuning berarti ada selisih, merah
berarti gagal. Ketiganya hanya untuk teks dan ikon status, tidak untuk
hiasan, latar besar, atau tombol. Warna selalu disertai teks.

## Typography

| Role      | Font                                            | Variable      |
| --------- | ----------------------------------------------- | ------------- |
| UI text   | Inter                                           | `--font-sans` |
| Code/mono | Tidak dipakai. Angka memakai Inter `tabular-nums` | —           |

| Ukuran     | Nilai |
| ---------- | ----- |
| Judul      | 24px  |
| Subjudul   | 18px  |
| Isi        | 16px  |
| Keterangan | 13px  |

## Spacing

Kelipatan 4: 8, 12, 16, 24, dan 32px. Tombol dan isian minimal
setinggi 48px.

## Border Radius

| Context           | Class                     |
| ----------------- | ------------------------- |
| Inline / small UI | `rounded-[6px]`           |
| Cards / panels    | `rounded-[8px]`           |
| Modals / overlays | `rounded-[12px]`          |

## Component Library

shadcn/ui di atas Tailwind CSS. Tambahkan komponen lewat CLI, jangan
menulis dari nol. Komponen awal: Button, Input, Select, Table, Dialog,
Drawer, Sidebar, Badge, dan Toast.

## Layout Patterns

- HP (petugas): satu kolom, menu bawah berisi Hari ini, Barang, Kas,
  dan Akun.
- Laptop (ketua, sekretaris, dan bendahara): menu samping berisi Ringkasan, Produk,
  Penitip, Kas, Buku besar, Usaha, dan Jadwal. Isi di sebelah kanan.
- Satu aplikasi untuk keduanya. Tampilan mengikuti ukuran layar dan
  menu mengikuti peran.
- "Hari ini" menunjukkan tugas petugas yang belum selesai.
- Ringkasan ketua menempatkan "Perlu dicek" di atas daftar transaksi.
- Barang masuk: pilih produk; penitip dan harga tampil otomatis; isi
  jumlah.
- Catat penjualan: daftar barang awet dan jasa dengan tombol kurang
  dan tambah, serta total bayar. Jasa tidak menampilkan stok. Jumlah
  juga bisa diketik.
- Hitung sisa: isi sisa per makanan; jumlah terjual langsung tampil.
  Barang rusak punya kolom sendiri.
- Tutup kas: jumlah seharusnya, uang di laci, selisih, dan kolom
  keterangan kalau ada selisih.

## Icons

Lucide React, hanya ikon garis. Ukuran `h-4 w-4` (16px) di dalam teks
dan `h-5 w-5` (20px) untuk tombol dan menu.
