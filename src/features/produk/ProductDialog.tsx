import { useEffect, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { FormField } from "@/components/FormField"
import { RupiahInput } from "@/components/RupiahInput"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toUserMessage } from "@/lib/errors"
import { formatDateTime, formatRupiah } from "@/lib/format"
import {
  createProduct,
  listActiveConsignorOptions,
  listPriceHistory,
  setProductActive,
  updateProduct,
  type ConsignorOption,
} from "./api"
import {
  KIND_LABELS,
  OWNER_LABELS,
  OWNER_TYPES,
  PAYMENT_SCHEDULES,
  PRODUCT_KINDS,
  SCHEDULE_LABELS,
  isOwnerType,
  isPaymentSchedule,
  isProductKind,
  type PriceChange,
  type Product,
  type ProductInput,
} from "./types"
import { validateProduct, type ProductErrors } from "./validation"

type Props = {
  open: boolean
  product: Product | null
  canEdit: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

const EMPTY: ProductInput = {
  name: "",
  kind: "",
  ownerType: "",
  consignorId: "",
  consignPrice: null,
  salePrice: null,
  paymentSchedule: "",
}

function toInput(p: Product | null): ProductInput {
  if (!p) return EMPTY
  return {
    name: p.name,
    kind: p.kind,
    ownerType: p.ownerType,
    consignorId: p.consignorId ?? "",
    consignPrice: p.consignPrice,
    salePrice: p.salePrice,
    paymentSchedule: p.paymentSchedule ?? "",
  }
}

export function ProductDialog({ open, product, canEdit, onOpenChange, onSaved }: Props) {
  const [input, setInput] = useState<ProductInput>(EMPTY)
  const [errors, setErrors] = useState<ProductErrors>({})
  const [saving, setSaving] = useState(false)
  const [consignors, setConsignors] = useState<ConsignorOption[]>([])
  const [history, setHistory] = useState<PriceChange[] | null>(null)
  const isNew = product === null
  const readOnly = !canEdit

  useEffect(() => {
    if (!open) return
    setInput(toInput(product))
    setErrors({})
    setHistory(null)
    if (isNew) {
      listActiveConsignorOptions()
        .then(setConsignors)
        .catch((e: unknown) => toast.error(toUserMessage(e)))
    } else {
      listPriceHistory(product.id)
        .then(setHistory)
        .catch(() => setHistory([]))
    }
  }, [open, product, isNew])

  function set<K extends keyof ProductInput>(key: K, value: ProductInput[K]) {
    setInput((prev) => {
      const next = { ...prev, [key]: value }
      // Jasa selalu milik koperasi.
      if (key === "kind" && value === "service") next.ownerType = "cooperative"
      // Usulan jadwal bayar: makanan harian, lainnya mingguan.
      if ((key === "kind" || key === "ownerType") && next.ownerType === "consignor" && !prev.paymentSchedule) {
        next.paymentSchedule = next.kind === "food" ? "daily" : next.kind ? "weekly" : ""
      }
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = validateProduct(input)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setSaving(true)
    try {
      if (isNew) {
        const saved = await createProduct(result.value)
        toast.success(`${saved.name} ditambahkan dengan SKU ${saved.sku}.`)
      } else {
        const { name, sale_price, consign_price, payment_schedule } = result.value
        await updateProduct(product.id, { name, sale_price, consign_price, payment_schedule })
        toast.success("Produk disimpan.")
      }
      onSaved()
      onOpenChange(false)
    } catch (error) {
      toast.error(toUserMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive() {
    if (!product) return
    setSaving(true)
    try {
      const saved = await setProductActive(product.id, !product.isActive)
      toast.success(saved.isActive ? `${saved.name} aktif lagi.` : `${saved.name} ditandai tidak aktif.`)
      onSaved()
      onOpenChange(false)
    } catch (error) {
      toast.error(toUserMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const isConsignment = input.ownerType === "consignor"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-subtitle">
            {isNew ? "Tambah produk" : `${product.sku} · ${product.name}`}
          </DialogTitle>
          <DialogDescription>
            {isNew
              ? "SKU dibuat otomatis setelah disimpan."
              : readOnly
                ? "Hanya ketua dan sekretaris yang bisa mengubah produk."
                : "Jenis, pemilik, dan penitip tidak bisa diubah. Harga baru berlaku untuk barang masuk berikutnya."}
          </DialogDescription>
        </DialogHeader>

        <form id="product-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <FormField label="Nama *" error={errors.name}>
            <Input
              value={input.name}
              disabled={readOnly}
              onChange={(e) => set("name", e.target.value)}
              aria-invalid={!!errors.name}
            />
          </FormField>

          <FormField label="Jenis *" error={errors.kind}>
            <Select
              value={input.kind}
              disabled={!isNew}
              onValueChange={(v) => set("kind", isProductKind(v) ? v : "")}
            >
              <SelectTrigger className="w-full" aria-invalid={!!errors.kind}>
                <SelectValue placeholder="Pilih jenis" />
              </SelectTrigger>
              <SelectContent>
                {PRODUCT_KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {KIND_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Pemilik *" error={errors.ownerType}>
            <Select
              value={input.ownerType}
              disabled={!isNew || input.kind === "service"}
              onValueChange={(v) => set("ownerType", isOwnerType(v) ? v : "")}
            >
              <SelectTrigger className="w-full" aria-invalid={!!errors.ownerType}>
                <SelectValue placeholder="Pilih pemilik" />
              </SelectTrigger>
              <SelectContent>
                {OWNER_TYPES.map((o) => (
                  <SelectItem key={o} value={o}>
                    {OWNER_LABELS[o]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          {isConsignment && (
            <FormField label="Penitip *" error={errors.consignorId}>
              {isNew ? (
                <Select value={input.consignorId} onValueChange={(v) => set("consignorId", v)}>
                  <SelectTrigger className="w-full" aria-invalid={!!errors.consignorId}>
                    <SelectValue placeholder={consignors.length ? "Pilih penitip" : "Belum ada penitip aktif"} />
                  </SelectTrigger>
                  <SelectContent>
                    {consignors.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input value={product.consignorName ?? "Tidak ada"} disabled />
              )}
            </FormField>
          )}

          <FormField
            label="Harga jual *"
            hint={isNew ? undefined : "Berlaku untuk barang masuk berikutnya."}
            error={errors.salePrice}
          >
            <RupiahInput
              value={input.salePrice}
              disabled={readOnly}
              invalid={!!errors.salePrice}
              onChange={(v) => set("salePrice", v)}
            />
          </FormField>

          {isConsignment && (
            <>
              <FormField
                label="Harga setor *"
                hint="Yang dibayarkan ke penitip per barang terjual."
                error={errors.consignPrice}
              >
                <RupiahInput
                  value={input.consignPrice}
                  disabled={readOnly}
                  invalid={!!errors.consignPrice}
                  onChange={(v) => set("consignPrice", v)}
                />
              </FormField>

              {input.salePrice && input.consignPrice && input.consignPrice <= input.salePrice ? (
                <p className="text-caption text-ink-muted">
                  Bagian koperasi per barang:{" "}
                  <span className="tabular-nums">{formatRupiah(input.salePrice - input.consignPrice)}</span>
                </p>
              ) : null}

              <FormField label="Jadwal bayar penitip *" error={errors.paymentSchedule}>
                <Select
                  value={input.paymentSchedule}
                  disabled={readOnly}
                  onValueChange={(v) => set("paymentSchedule", isPaymentSchedule(v) ? v : "")}
                >
                  <SelectTrigger className="w-full" aria-invalid={!!errors.paymentSchedule}>
                    <SelectValue placeholder="Pilih jadwal" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_SCHEDULES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {SCHEDULE_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </>
          )}
        </form>

        {!isNew && (
          <section className="flex flex-col gap-2 border-t border-line pt-4">
            <h3 className="text-body font-medium">Riwayat harga</h3>
            {history === null ? (
              <p className="text-caption text-ink-muted">Memuat…</p>
            ) : history.length === 0 ? (
              <p className="text-caption text-ink-muted">Riwayat tidak bisa dimuat.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {history.map((h) => (
                  <li key={h.id} className="text-caption">
                    <span className="tabular-nums text-ink-muted">{formatDateTime(h.changedAt)}</span>
                    {" · "}
                    {h.changedByName}: jual{" "}
                    <span className="tabular-nums">
                      {h.oldSalePrice !== null && h.oldSalePrice !== h.newSalePrice
                        ? `${formatRupiah(h.oldSalePrice)} → `
                        : ""}
                      {formatRupiah(h.newSalePrice)}
                    </span>
                    {h.newConsignPrice !== null && (
                      <>
                        , setor{" "}
                        <span className="tabular-nums">
                          {h.oldConsignPrice !== null && h.oldConsignPrice !== h.newConsignPrice
                            ? `${formatRupiah(h.oldConsignPrice)} → `
                            : ""}
                          {formatRupiah(h.newConsignPrice)}
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {canEdit && (
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            {!isNew ? (
              <Button type="button" variant="outline" onClick={handleToggleActive} disabled={saving}>
                {product.isActive ? "Tandai tidak aktif" : "Aktifkan lagi"}
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" form="product-form" disabled={saving}>
              {saving ? "Menyimpan…" : "Simpan"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
