import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { StateMessage } from "@/components/StateMessage"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toUserMessage } from "@/lib/errors"
import { cn } from "@/lib/utils"
import { listConsignors } from "./api"
import { ConsignorDialog } from "./ConsignorDialog"
import { AFFILIATION_LABELS, type Consignor } from "./types"

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; consignors: Consignor[] }

export function ConsignorsPanel() {
  const [state, setState] = useState<LoadState>({ status: "loading" })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Consignor | null>(null)

  const load = useCallback(() => {
    setState({ status: "loading" })
    listConsignors()
      .then((consignors) => setState({ status: "ready", consignors }))
      .catch((error: unknown) => setState({ status: "error", message: toUserMessage(error) }))
  }, [])

  useEffect(load, [load])

  function openNew() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(consignor: Consignor) {
    setEditing(consignor)
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={openNew} className="w-full @sm:w-auto">
          <Plus aria-hidden />
          Tambah penitip
        </Button>
      </div>

      {state.status === "loading" && <StateMessage kind="loading">Memuat daftar penitip…</StateMessage>}

      {state.status === "error" && (
        <StateMessage kind="error" onRetry={load}>
          {state.message}
        </StateMessage>
      )}

      {state.status === "ready" && state.consignors.length === 0 && (
        <StateMessage kind="empty">Belum ada penitip. Tambahkan penitip sebelum mendaftarkan produk titipan.</StateMessage>
      )}

      {state.status === "ready" && state.consignors.length > 0 && (
        <div className="overflow-hidden rounded-[14px] border border-line bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Nama</TableHead>
                <TableHead className="hidden @xl:table-cell">Asal</TableHead>
                <TableHead className="hidden @xl:table-cell">Nomor HP</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.consignors.map((c) => (
                <TableRow
                  key={c.id}
                  onClick={() => openEdit(c)}
                  className={cn("cursor-pointer", !c.isActive && "text-ink-muted")}
                >
                  <TableCell>
                    <button
                      type="button"
                      className="min-h-6 text-left font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
                      onClick={(e) => {
                        e.stopPropagation()
                        openEdit(c)
                      }}
                    >
                      {c.name}
                    </button>
                    <span className="block text-caption text-ink-muted @xl:hidden">
                      {AFFILIATION_LABELS[c.affiliation]}
                      {c.phone && <span className="tabular-nums"> · {c.phone}</span>}
                    </span>
                  </TableCell>
                  <TableCell className="hidden @xl:table-cell">{AFFILIATION_LABELS[c.affiliation]}</TableCell>
                  <TableCell className="hidden tabular-nums @xl:table-cell">
                    {c.phone ?? <span className="text-ink-muted">Belum diisi</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.isActive ? (
                      <span className="font-semibold">Aktif</span>
                    ) : (
                      <span className="text-ink-muted">Tidak aktif</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <ConsignorDialog
        open={dialogOpen}
        consignor={editing}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </div>
  )
}
