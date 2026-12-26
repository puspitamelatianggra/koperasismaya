import { useCallback, useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { toast } from "sonner"
import { FormField } from "@/components/FormField"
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
    (id: string | null) => (id ? (staff.find((s) => s.id === id)?.fullName ?? "Guru") : "—"),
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
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" aria-label="Minggu sebelumnya" onClick={() => setWeekOf(addDays(weekOf, -7))}>
          <ChevronLeft className="size-[1.25em]" />
        </Button>
        <div className="text-center">
          <p className="text-body font-medium">Minggu {formatDate(days[0] ?? weekOf)}</p>
          {!days.includes(today) && (
            <button type="button" className="text-caption text-ink-muted underline" onClick={() => setWeekOf(today)}>
              Kembali ke minggu ini
            </button>
          )}
        </div>
        <Button variant="outline" size="icon" aria-label="Minggu berikutnya" onClick={() => setWeekOf(addDays(weekOf, 7))}>
          <ChevronRight className="size-[1.25em]" />
        </Button>
      </div>

      {error && <p className="text-body text-error">{error}</p>}

      <ul className="flex flex-col rounded-[16px] border border-line bg-card">
        {days.map((date) => {
          const shift = shiftOn(date)
          return (
            <li key={date} className="border-b border-line last:border-b-0">
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setEditingDate(date)}
                className={cn(
                  "flex min-h-16 w-full flex-col items-start gap-1 px-4 py-3 text-left",
                  canEdit && "hover:bg-surface",
                  date === today && "bg-surface",
                )}
              >
                <span className="text-body font-medium">
                  {formatDate(date)}
                  {date === today && <span className="text-caption text-ink-muted"> · Hari ini</span>}
                </span>
                {shifts === null ? (
                  <span className="text-caption text-ink-muted">Memuat…</span>
                ) : shift ? (
                  <span className="text-caption">
                    Utama: {nameOf(shift.mainUserId)} · Pengganti: {nameOf(shift.backupUserId)}
                  </span>
                ) : (
                  <span className="text-caption text-ink-muted">Belum ada jadwal</span>
                )}
              </button>
            </li>
          )
        })}
      </ul>

      <section className="flex flex-col gap-2">
        <h2 className="text-subtitle font-semibold">Perubahan terakhir</h2>
        {changes.length === 0 ? (
          <p className="text-caption text-ink-muted">Belum ada perubahan.</p>
        ) : (
          <ul className="flex flex-col gap-2">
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
