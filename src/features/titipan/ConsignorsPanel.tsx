import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"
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
        <Button onClick={openNew}>
          <Plus className="size-[1.25em]" aria-hidden />
          Tambah penitip
        </Button>
      </div>

      {state.status === "loading" && <p className="text-body text-ink-muted">Memuat daftar penitip…</p>}

      {state.status === "error" && (
        <div className="flex flex-col items-start gap-3 rounded-[16px] border border-line bg-card p-4">
          <p className="text-body text-error">{state.message}</p>
          <Button variant="outline" onClick={load}>
            Coba lagi
          </Button>
        </div>
      )}

      {state.status === "ready" && state.consignors.length === 0 && (
        <p className="rounded-[16px] border border-line bg-surface p-4 text-body text-ink-muted">
          Belum ada penitip. Tambahkan penitip sebelum mendaftarkan produk titipan.
        </p>
      )}

      {state.status === "ready" && state.consignors.length > 0 && (
        <div className="rounded-[16px] border border-line bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead className="hidden sm:table-cell">Asal</TableHead>
                <TableHead className="hidden sm:table-cell">Nomor HP</TableHead>
                <TableHead>Status</TableHead>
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
                      className="text-left font-medium underline-offset-4 hover:underline"
                      onClick={(e) => {
                        e.stopPropagation()
                        openEdit(c)
                      }}
                    >
                      {c.name}
                    </button>
                    <span className="block text-caption text-ink-muted sm:hidden">
                      {AFFILIATION_LABELS[c.affiliation]}
                    </span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{AFFILIATION_LABELS[c.affiliation]}</TableCell>
                  <TableCell className="hidden tabular-nums sm:table-cell">{c.phone ?? "—"}</TableCell>
                  <TableCell>{c.isActive ? "Aktif" : "Tidak aktif"}</TableCell>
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
