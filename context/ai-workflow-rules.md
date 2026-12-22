# AI Workflow Rules

## Approach

Bangun proyek ini bertahap, satu unit per sesi, berdasarkan enam file
konteks. File konteks menentukan apa yang dibangun, bagaimana caranya,
dan sejauh mana kemajuannya. Selalu kerjakan sesuai file ini. Jangan
menebak atau menambah perilaku sendiri.

Pemilik proyek membangun dengan bantuan AI. Aplikasi ini mengurus uang
bersama, jadi jelaskan perubahan yang menyangkut uang dengan bahasa
sederhana.

Baca keenam file sebelum mulai:

1. `project-overview.md`
2. `architecture.md`
3. `ui-context.md`
4. `code-standards.md`
5. `ai-workflow-rules.md`
6. `progress-tracker.md`

## Scoping Rules

- Work on one feature unit at a time
- Prefer small, verifiable increments over large
  speculative changes
- Do not combine unrelated system boundaries in a
  single implementation step
- Ikuti urutan unit di `progress-tracker.md`

## Deploy

- Coba di komputer lokal atau deploy preview dulu.
- Rilis ke alamat utama hanya setelah unit selesai dan disetujui
  pemilik proyek, karena setiap rilis memakai kredit Netlify.

## When to Split Work

Split an implementation step if it combines:

- Lebih dari satu unit di `progress-tracker.md`
- Perubahan hitungan uang di `supabase/` dan perubahan tampilan yang
  tidak terkait
- Perilaku yang belum dijelaskan di file konteks

If a change cannot be verified end to end quickly,
the scope is too broad — split it.

## Handling Missing Requirements

- Do not invent product behavior not defined in the
  context files
- If a requirement is ambiguous, resolve it in the
  relevant context file before implementing
- If a requirement is missing, add it as an open question
  in `progress-tracker.md` before continuing
- Kalau unit yang dikerjakan menyentuh tanda
  `[BELUM DIPUTUSKAN: Qn]`, berhenti dan tanyakan ke pemilik proyek.
  Setelah dijawab, ganti semua tanda Qn itu di file konteks.

## Protected Files

Do not modify the following unless explicitly instructed:

- `supabase/migrations/*` — migrasi yang sudah dijalankan

## Keeping Docs in Sync

Update the relevant context file whenever implementation
changes:

- System architecture or boundaries
- Storage model decisions
- Code conventions or standards
- Feature scope

## Mode Bangun Terus (ditetapkan pemilik proyek, 2026-12-23)

Pemilik proyek ingin aplikasi jadi dulu, baru dicoba. Karena itu:

- Unit dikerjakan berurutan tanpa menunggu pemilik proyek di setiap
  unit. Setiap unit tetap punya migrasi, uji otomatis, dan commit
  sendiri.
- Langkah yang butuh pemilik proyek (menjalankan migrasi, membuat akun,
  mencoba di HP) dikumpulkan dan dikerjakan sekaligus di akhir.
- Kalau detail produk belum ditentukan, pakai pilihan paling sederhana
  yang tidak melanggar Invariants, lalu catat sebagai "keputusan
  sementara" di `progress-tracker.md` untuk ditinjau.
- Daftar di bawah tetap berlaku, tetapi poin 5–7 diperiksa bersama di
  akhir, bukan per unit.

## Before Moving to the Next Unit

1. The current unit works end to end within its defined scope
2. No invariant defined in `architecture.md` was violated
3. `progress-tracker.md` reflects the completed work
4. `npm run build` passes
5. Contoh hitungan pada kriteria selesai unit lolos uji otomatis
6. Hak akses diuji dengan peran yang salah dan ditolak
7. Pemilik proyek sudah mencobanya di HP dengan akun petugas
8. Perubahan sudah tersimpan di Git
