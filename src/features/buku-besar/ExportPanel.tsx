import { useState } from "react"
import { Download } from "lucide-react"
import { toast } from "sonner"
import { Card } from "@/components/Card"
import { StatusText } from "@/components/StatusText"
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
    <Card title="Ekspor data" className="max-w-2xl">
      <div className="flex flex-col gap-4">
        <p className="text-body">
          Supabase gratis tidak punya backup otomatis. Ekspor setiap minggu dan sebelum libur panjang, lalu simpan
          filenya di tempat aman.
        </p>
        <p className="text-body">
          {last ? (
            <span className="text-ink-muted">
              Terakhir diekspor dari perangkat ini:{" "}
              <b className="text-ink tabular-nums">{formatDateTime(last)}</b>
            </span>
          ) : (
            <StatusText tone="warning">Belum pernah diekspor dari perangkat ini.</StatusText>
          )}
        </p>
        <div>
          <Button onClick={handleExport} disabled={progress !== null} aria-live="polite">
            <Download aria-hidden />
            {progress ? `Mengunduh ${progress.done + 1}/${progress.total}…` : "Unduh semua data (zip)"}
          </Button>
        </div>
      </div>
    </Card>
  )
}
