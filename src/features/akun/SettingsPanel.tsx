import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { RowList } from "@/components/Card"
import { Section } from "@/components/Page"
import { RupiahInput } from "@/components/RupiahInput"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatDateTime, formatRupiah } from "@/lib/format"
import { listSettings, updateSetting, type Setting } from "./settings"

/** Nominal yang bisa diatur ketua (uang kembalian, fee). */
export function SettingsPanel({ canEdit }: { canEdit: boolean }) {
  const [settings, setSettings] = useState<Setting[] | null>(null)
  const [drafts, setDrafts] = useState<Record<string, number | null | undefined>>({})
  const [saving, setSaving] = useState<string | null>(null)

  const load = useCallback(() => {
    listSettings()
      .then(setSettings)
      .catch(() => setSettings([]))
  }, [])

  useEffect(load, [load])

  async function save(key: string) {
    const value = drafts[key]
    if (value === null || value === undefined) return
    setSaving(key)
    try {
      await updateSetting(key, value)
      toast.success("Pengaturan disimpan.")
      setDrafts((d) => ({ ...d, [key]: undefined }))
      load()
    } catch (e) {
      toast.error(toUserMessage(e))
    } finally {
      setSaving(null)
    }
  }

  if (!settings || settings.length === 0) return null

  return (
    <Section
      title="Pengaturan"
      description={canEdit ? "Nominal ini dipakai di seluruh aplikasi." : "Hanya ketua yang bisa mengubah nominal ini."}
    >
      <RowList>
        {settings.map((s) => {
          const draft = drafts[s.key]
          const inputId = `setting-${s.key}`
          return (
            <li key={s.key} className="flex flex-col gap-2 px-4 py-4 md:px-5">
              {canEdit ? (
                <label htmlFor={inputId} className="text-body font-semibold">
                  {s.label}
                </label>
              ) : (
                <p className="text-body font-semibold">{s.label}</p>
              )}
              {canEdit ? (
                <div className="flex gap-2">
                  <div className="min-w-0 flex-1">
                    <RupiahInput
                      id={inputId}
                      value={draft === undefined ? s.value : draft}
                      onChange={(v) => setDrafts((d) => ({ ...d, [s.key]: v }))}
                    />
                  </div>
                  <Button
                    disabled={draft === undefined || draft === null || draft === s.value || saving === s.key}
                    onClick={() => save(s.key)}
                  >
                    Simpan
                  </Button>
                </div>
              ) : (
                <p className="text-figure font-bold tabular-nums">
                  {formatRupiah(s.value)}
                </p>
              )}
              <p className="text-caption text-ink-muted">
                Diubah <span className="tabular-nums">{formatDateTime(s.updatedAt)}</span>
              </p>
            </li>
          )
        })}
      </RowList>
    </Section>
  )
}
