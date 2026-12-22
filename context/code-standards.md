# Code Standards

> Tanda `[BELUM DIPUTUSKAN: Qn]` merujuk ke Open Questions di
> `progress-tracker.md`. Jangan diisi dengan tebakan.

## General

- Setiap folder mengerjakan tanggung jawabnya sendiri sesuai System
  Boundaries di `architecture.md`.
- Halaman di `src/pages/` tidak berisi logika bisnis.
- Hitungan uang resmi tidak ditulis di `src/`.
- Nama variabel, fungsi, dan tabel memakai bahasa Inggris. Nama folder
  fitur tetap seperti di `architecture.md`.
- Semua teks yang dilihat pengguna memakai bahasa Indonesia.
- Pakai istilah yang sama di seluruh kode:

| Istilah     | Nama di kode   |
| ----------- | -------------- |
| Penitip     | `consignor`    |
| Harga setor | `consign_price` |
| Harga jual  | `sale_price`   |
| Barang masuk | `stock_batch` |
| Tutup kas   | `cash_closing` |
| Jadwal jaga | `shift`        |
| Jurnal      | `journal_entry` |
| Pemilik produk | `owner_type`: `consignor` atau `cooperative` |
| Jasa        | `service`      |

## TypeScript

- Seluruh kode `src/` memakai TypeScript.
- Mode strict wajib aktif.
- Jangan memakai `any`. Pakai tipe yang jelas.
- Periksa masukan pengguna sebelum dikirim, lalu periksa lagi di
  database.

## React + Vite

- Rute memakai komponen di `src/pages/`, fiturnya berada di
  `src/features/`.
- Akses Supabase melalui koneksi bersama di `src/lib/`.
- Pengambilan data berada di folder fiturnya, bukan di dalam komponen
  umum.

## Styling

- Pakai token warna di `ui-context.md`. Tidak ada nilai hex langsung
  di komponen.
- Jarak memakai kelipatan 4px.
- Tombol dan isian minimal setinggi 48px.
- Angka uang rata kanan dan memakai `tabular-nums`.
- Warna status selalu disertai teks.

## API Routes

Proyek ini tidak punya server API sendiri. Aturan berikut berlaku
untuk fungsi database yang dipanggil dari aplikasi.

- Periksa peran pengguna sebelum mengubah data.
- Tolak masukan yang melanggar aturan, misalnya jumlah melebihi stok.
- Simpan transaksi dan jurnalnya dalam satu fungsi, sehingga keduanya
  berhasil atau gagal bersama.
- Semua fungsi memakai bentuk galat yang sama. Aplikasi menampilkannya
  sebagai kalimat bahasa Indonesia yang menjelaskan cara memperbaikinya.

## Data and Storage

- Data transaksi disimpan di database.
- Foto nota dan bukti bayar disimpan di Supabase Storage, bukan di
  database.
- Uang memakai bilangan bulat rupiah, tidak pernah desimal.
- Setiap tabel baru langsung diberi Row Level Security.
- Setiap hitungan uang dan aturan akses punya uji otomatis.
- Migrasi yang sudah dijalankan tidak diubah. Buat migrasi baru.

## File Organization

- `src/pages/` — Halaman per rute
- `src/features/` — Kode per fitur
- `src/components/` — Komponen umum
- `src/lib/` — Koneksi Supabase dan format rupiah
- `supabase/migrations/` — Perubahan database, hak akses, fungsi
- `supabase/tests/` — Uji hitungan dan hak akses
