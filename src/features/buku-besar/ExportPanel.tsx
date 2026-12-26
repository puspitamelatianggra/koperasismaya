import { useState } from "react"
import { Download } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatDateTime } from "@/lib/format"
import { exportAllData, lastExportAt, type ExportProgress } from "./export"

export function ExportPanel() {
  const [progress, setProgress] = useState<ExportProgress | null>(null)
  const [last, setLast] = useState(lastExportAt())

  async function handleExport() {
    setProgress({ done: 0, total: 1, table: "" })
    try {
      const { rows } = await exportAllData(setProgress)
      toast.success(`Ekspor selesai: ${rows.toLocaleString("id-ID")} baris.`)
      setLast(lastExportAt())
    } catch (e) {
      toast.error(toUserMessage(e))
    } finally {
      setProgress(null)
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-[16px] border border-line bg-card p-4">
      <h2 className="text-subtitle font-semibold">Ekspor data</h2>
      <p className="text-body text-ink-muted">
        Supabase gratis tidak punya backup otomatis. Ekspor setiap minggu dan sebelum libur panjang, lalu simpan filenya
        di tempat aman.
      </p>
      <p className="text-caption text-ink-muted">
        {last ? (
          <>
            Terakhir diekspor dari perangkat ini: <span className="tabular-nums">{formatDateTime(last)}</span>
          </>
        ) : (
          "Belum pernah diekspor dari perangkat ini."
        )}
      </p>
      <div>
        <Button variant="outline" onClick={handleExport} disabled={progress !== null}>
          <Download className="size-[1.25em]" aria-hidden />
          {progress ? `Mengunduh ${progress.done + 1}/${progress.total}…` : "Unduh semua data"}
        </Button>
      </div>
    </section>
  )
}
