import { Camera } from "lucide-react"

type Props = { file: File | null; onChange: (file: File | null) => void; label?: string }

/** Ambil foto dari kamera HP atau pilih dari galeri. */
export function PhotoInput({ file, onChange, label = "Foto bukti (opsional)" }: Props) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border border-dashed border-line px-4 py-3 text-body hover:bg-surface">
      <Camera className="size-[1.25em] shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{file ? file.name : label}</span>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
    </label>
  )
}
