import { useCallback, useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { toast } from "sonner"
import { FormField } from "@/components/FormField"
import { StateMessage } from "@/components/StateMessage"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addDays, schoolWeek } from "@/lib/dates"
import { toUserMessage } from "@/lib/errors"
import { formatDate, formatDateTime, todayJakarta } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  deleteShift,
  listRecentShiftChanges,
  listShifts,
  listStaff,
  saveShift,
  type Shift,
  type ShiftChange,
  type StaffMember,
} from "./shifts"

const NO_BACKUP = "none"

export function SchedulePanel({ canEdit }: { canEdit: boolean }) {
  const today = todayJakarta()
  const [weekOf, setWeekOf] = useState(today)
  const days = useMemo(() => schoolWeek(weekOf), [weekOf])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [shifts, setShifts] = useState<Shift[] | null>(null)
  const [changes, setChanges] = useState<ShiftChange[]>([])
  const [error, setError] = useState<string | null>(null)
  const [editingDate, setEditingDate] = useState<string | null>(null)

  const nameOf = useCallback(
    (id: string | null) => (id ? (staff.find((s) => s.id === id)?.fullName ?? "Guru") : "tidak ada"),
    [staff],
  )

  const load = useCallback(() => {
    const first = days[0]
    const last = days[days.length - 1]
    if (!first || !last) return
    Promise.all([listStaff(), listShifts(first, last), listRecentShiftChanges()])
      .then(([s, sh, ch]) => {
        setStaff(s)
        setShifts(sh)
        setChanges(ch)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [days])

  useEffect(load, [load])

  const shiftOn = (date: string) => shifts?.find((s) => s.shiftDate === date) ?? null

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3" aria-label="Jadwal minggu ini">
        <div className="flex items-center justify-between gap-2">
          <Button variant="outline" size="icon" aria-label="Minggu sebelumnya" onClick={() => setWeekOf(addDays(weekOf, -7))}>
            <ChevronLeft className="size-[1.25em]" aria-hidden />
          </Button>
          <div className="flex min-w-0 flex-col items-center text-center">
            <h2 className="text-body font-bold">Minggu {formatDate(days[0] ?? weekOf)}</h2>
            {!days.includes(today) && (
              <button
                type="button"
                className="min-h-11 text-caption font-semibold text-primary underline underline-offset-4"
                onClick={() => setWeekOf(today)}
              >
                Kembali ke minggu ini
              </button>
            )}
          </div>
          <Button variant="outline" size="icon" aria-label="Minggu berikutnya" onClick={() => setWeekOf(addDays(weekOf, 7))}>
            <ChevronRight className="size-[1.25em]" aria-hidden />
          </Button>
        </div>

        {error && <StateMessage kind="error" onRetry={load}>{error}</StateMessage>}

        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-card">
          {days.map((date) => {
            const shift = shiftOn(date)
            return (
              <li key={date}>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setEditingDate(date)}
                  className={cn(
                    "flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left disabled:cursor-default disabled:opacity-100 md:px-5",
                    canEdit && "hover:bg-surface/50",
                    date === today && "bg-surface/60",
                  )}
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2 text-body font-bold">
                      {formatDate(date)}
                      {date === today && (
                        <span className="rounded-[6px] bg-primary px-1.5 text-caption font-bold text-white">Hari ini</span>
                      )}
                    </span>
                    {shifts === null ? (
                      <span className="text-caption text-ink-muted">Memuat…</span>
                    ) : shift ? (
                      <span className="text-caption">
                        <span className="text-ink-muted">Utama</span> <b>{nameOf(shift.mainUserId)}</b>
                        <span className="text-ink-muted"> · Pengganti</span> <b>{nameOf(shift.backupUserId)}</b>
                      </span>
                    ) : (
                      <span className="text-caption font-semibold text-warning">Belum ada jadwal</span>
                    )}
                  </span>
                  {canEdit && <span className="shrink-0 text-caption font-semibold text-primary">Ubah</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-subtitle font-bold">Perubahan terakhir</h2>
        {changes.length === 0 ? (
          <p className="text-body text-ink-muted">Belum ada perubahan.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {changes.map((c) => (
              <li key={c.id} className="text-caption">
                <span className="tabular-nums text-ink-muted">{formatDateTime(c.changedAt)}</span> ·{" "}
                {nameOf(c.changedBy)}{" "}
                {c.action === "delete"
                  ? `menghapus jadwal ${formatDate(c.shiftDate)}`
                  : c.action === "insert"
                    ? `mengisi ${formatDate(c.shiftDate)}: ${nameOf(c.newMain)}, pengganti ${nameOf(c.newBackup)}`
                    : `mengubah ${formatDate(c.shiftDate)}: ${nameOf(c.oldMain)} → ${nameOf(c.newMain)}, pengganti ${nameOf(c.oldBackup)} → ${nameOf(c.newBackup)}`}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ShiftDialog
        date={editingDate}
        shift={editingDate ? shiftOn(editingDate) : null}
        staff={staff}
        onClose={() => setEditingDate(null)}
        onSaved={load}
      />
    </div>
  )
}

function ShiftDialog({
  date,
  shift,
  staff,
  onClose,
  onSaved,
}: {
  date: string | null
  shift: Shift | null
  staff: StaffMember[]
  onClose: () => void
  onSaved: () => void
}) {
  const [mainId, setMainId] = useState("")
  const [backupId, setBackupId] = useState(NO_BACKUP)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const petugas = staff.filter((s) => s.isPetugas)

  useEffect(() => {
    setMainId(shift?.mainUserId ?? "")
    setBackupId(shift?.backupUserId ?? NO_BACKUP)
    setFormError(null)
  }, [date, shift])

  async function handleSave() {
    if (!date) return
    if (!mainId) {
      setFormError("Pilih petugas utama.")
      return
    }
    if (backupId === mainId) {
      setFormError("Pengganti harus orang yang berbeda.")
      return
    }
    setSaving(true)
    try {
      await saveShift(shift, date, mainId, backupId === NO_BACKUP ? null : backupId)
      toast.success("Jadwal disimpan.")
      onSaved()
      onClose()
    } catch (e) {
      toast.error(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!shift) return
    setSaving(true)
    try {
      await deleteShift(shift.id)
      toast.success("Jadwal dihapus.")
      onSaved()
      onClose()
    } catch (e) {
      toast.error(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={date !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-subtitle">Jadwal {date ? formatDate(date) : ""}</DialogTitle>
          <DialogDescription>Hanya petugas utama dan pengganti yang bisa mencatat pada hari ini.</DialogDescription>
        </DialogHeader>

        {petugas.length === 0 ? (
          <p className="text-body text-ink-muted">Belum ada guru dengan peran petugas.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <FormField label="Petugas utama *">
              <Select value={mainId} onValueChange={setMainId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih petugas" />
                </SelectTrigger>
                <SelectContent>
                  {petugas.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Pengganti">
              <Select value={backupId} onValueChange={setBackupId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_BACKUP}>Tidak ada</SelectItem>
                  {petugas
                    .filter((p) => p.id !== mainId)
                    .map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.fullName}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </FormField>
            {formError && <p className="text-caption text-error">{formError}</p>}
          </div>
        )}

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {shift ? (
            <Button variant="outline" onClick={handleDelete} disabled={saving}>
              Hapus jadwal
            </Button>
          ) : (
            <span />
          )}
          <Button onClick={handleSave} disabled={saving || petugas.length === 0}>
            {saving ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
