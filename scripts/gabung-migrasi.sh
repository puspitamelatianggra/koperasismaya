#!/usr/bin/env bash
# Menggabungkan migrasi menjadi satu file untuk ditempel di Supabase SQL Editor.
# Pakai: bash scripts/gabung-migrasi.sh [nama-file-pertama]
#   tanpa argumen: semua migrasi
#   dengan argumen: mulai dari file itu, misalnya 20261223000001_consignors.sql
set -euo pipefail
cd "$(dirname "$0")/.."
out=supabase/setup/jalankan-migrasi.sql
start="${1:-}"
{
  echo "-- Dibuat oleh scripts/gabung-migrasi.sh. Jangan diedit."
  echo "-- Jalankan di SQL Editor dengan peran postgres."
  echo "begin;"
  for f in supabase/migrations/*.sql; do
    name=$(basename "$f")
    if [[ -n "$start" && "$name" < "$start" ]]; then continue; fi
    echo
    echo "-- ===== $name ====="
    cat "$f"
  done
  echo
  echo "commit;"
} > "$out"
echo "Ditulis: $out"
