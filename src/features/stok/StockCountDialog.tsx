import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { toUserMessage } from "@/lib/errors"
import { usesLeftoverCount } from "@/features/produk/types"
import { recordStockCount, type StockLine } from "./api"

type Props = { open: boolean; lines: StockLine[]; onOpenChange: (open: boolean) => void; onSaved: () => void }
type Entry = { counted: string; reason: string }

/** Cek stok fisik barang awet (seminggu sekali). Makanan dicek lewat hitung sisa. */
export function StockCountDialog({ open, lines, onOpenChange, onSaved }: Props) {
  const goods = lines.filter((l) => l.product.kind !== "service" && !usesLeftoverCount(l.product.kind))
  const [entries, setEntries] = useState<Record<string, Entry>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setEntries({})
      setError(null)
    }
  }, [open])

  function set(id: string, field: keyof Entry, value: string) {
    setEntries((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { counted: "", reason: "" }), [field]: field === "counted" ? value.replace(/[^0-9]/g, "") : value },
    }))
  }

  async function handleSave() {
    const filled = goods.filter((l) => (entries[l.product.id]?.counted ?? "") !== "")
    if (filled.length === 0) return setError("Isi hasil hitung paling sedikit satu barang.")
    const missingReason = filled.find((l) => {
      const e = entries[l.product.id]
      return e && Number(e.counted) !== l.onHand && !e.reason.trim()
    })
    if (missingReason) return setError(`Isi alasan selisih ${missingReason.product.name}.`)

    setSaving(true)
    try {
      const { changed } = await recordStockCount(
        filled.map((l) => ({
          productId: l.product.id,
          counted: Number(entries[l.product.id]?.counted ?? 0),
          reason: entries[l.product.id]?.reason.trim() ?? "",
        })),
      )
      toast.success(changed === 0 ? "Cek stok cocok semua." : `Cek stok tersimpan, ${changed} barang disesuaikan.`)
      onSaved()
      onOpenChange(false)
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-subtitle">Cek stok fisik</DialogTitle>
          <DialogDescription>Hitung barang awet di rak. Kalau berbeda dari catatan, isi alasannya.</DialogDescription>
        </DialogHeader>
        {goods.length === 0 ? (
          <p className="text-body text-ink-muted">Belum ada barang awet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {goods.map((l) => {
              const e = entries[l.product.id] ?? { counted: "", reason: "" }
              const differs = e.counted !== "" && Number(e.counted) !== l.onHand
              return (
                <li key={l.product.id} className="flex flex-col gap-2 border-b border-line pb-4 last:border-b-0">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-body font-medium">{l.product.name}</p>
                      <p className="text-caption text-ink-muted">
                        tercatat <span className="tabular-nums">{l.onHand}</span>
                      </p>
                    </div>
                    <Input
                      aria-label={`Hitungan ${l.product.name}`}
                      inputMode="numeric"
                      className="w-24 text-right tabular-nums"
                      value={e.counted}
                      onChange={(ev) => set(l.product.id, "counted", ev.target.value)}
                    />
                  </div>
                  {differs && (
                    <>
                      <p className="text-caption text-warning">
                        Selisih {Number(e.counted) - l.onHand > 0 ? "+" : ""}
                        {Number(e.counted) - l.onHand}
                      </p>
                      <Input
                        aria-label={`Alasan selisih ${l.product.name}`}
                        placeholder="Alasan selisih"
                        value={e.reason}
                        onChange={(ev) => set(l.product.id, "reason", ev.target.value)}
                      />
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {error && <p className="text-caption text-error">{error}</p>}
        <DialogFooter>
          <Button onClick={handleSave} disabled={saving || goods.length === 0}>
            {saving ? "Menyimpan…" : "Simpan cek stok"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
