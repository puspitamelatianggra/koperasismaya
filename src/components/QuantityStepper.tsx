import { Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type Props = {
  value: number
  max?: number
  onChange: (value: number) => void
  label: string
}

/** Tombol kurang/tambah dengan jumlah yang juga bisa diketik. */
export function QuantityStepper({ value, max, onChange, label }: Props) {
  const clamp = (n: number) => Math.max(0, max === undefined ? n : Math.min(n, max))
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Kurangi ${label}`}
        disabled={value <= 0}
        onClick={() => onChange(clamp(value - 1))}
      >
        <Minus className="size-[1.25em]" />
      </Button>
      <Input
        aria-label={`Jumlah ${label}`}
        inputMode="numeric"
        className="w-16 px-1 text-center tabular-nums"
        value={value === 0 ? "" : String(value)}
        placeholder="0"
        onChange={(e) => {
          const digits = e.target.value.replace(/[^0-9]/g, "")
          onChange(clamp(digits ? Number(digits) : 0))
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={`Tambah ${label}`}
        disabled={max !== undefined && value >= max}
        onClick={() => onChange(clamp(value + 1))}
      >
        <Plus className="size-[1.25em]" />
      </Button>
    </div>
  )
}
