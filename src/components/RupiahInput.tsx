import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type Props = {
  value: number | null
  onChange: (value: number | null) => void
  invalid?: boolean
  disabled?: boolean
  id?: string
}

/** Isian uang: hanya angka, tampil dengan titik ribuan, rata kanan. */
export function RupiahInput({ value, onChange, invalid, disabled, id }: Props) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-body text-ink-muted">
        Rp
      </span>
      <Input
        id={id}
        inputMode="numeric"
        disabled={disabled}
        aria-invalid={invalid}
        className={cn("pl-10 text-right tabular-nums")}
        value={value === null ? "" : value.toLocaleString("id-ID")}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^0-9]/g, "")
          const parsed = digits ? Number(digits) : null
          onChange(parsed !== null && Number.isSafeInteger(parsed) ? parsed : null)
        }}
      />
    </div>
  )
}
