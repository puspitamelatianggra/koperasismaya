import { supabase } from "@/lib/supabase"
import type { PaymentSchedule } from "@/features/produk/types"

export type Payable = {
  consignorId: string
  consignorName: string
  schedule: PaymentSchedule
  owed: number
  paid: number
  outstanding: number
  lastPaidAt: string | null
}

export async function listPayables(): Promise<Payable[]> {
  const { data, error } = await supabase.rpc("list_consignor_payables")
  if (error) throw error
  return (
    data as {
      consignor_id: string
      consignor_name: string
      payment_schedule: PaymentSchedule
      owed: number
      paid: number
      outstanding: number
      last_paid_at: string | null
    }[]
  ).map((r) => ({
    consignorId: r.consignor_id,
    consignorName: r.consignor_name,
    schedule: r.payment_schedule,
    owed: r.owed,
    paid: r.paid,
    outstanding: r.outstanding,
    lastPaidAt: r.last_paid_at,
  }))
}

/** Foto disimpan di receipts/<id pengguna>/<nama acak>. */
export async function uploadReceiptPhoto(file: File, folder: string): Promise<string> {
  const { data: auth } = await supabase.auth.getUser()
  const userId = auth.user?.id
  if (!userId) throw new Error("Harus masuk dulu.")
  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg"
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from("receipts").upload(path, file, { contentType: file.type })
  if (error) throw error
  return path
}

export async function payConsignor(
  consignorId: string,
  schedule: PaymentSchedule,
  proofPath: string | null,
  note: string,
): Promise<{ amount: number }> {
  const { data, error } = await supabase.rpc("pay_consignor", {
    p_consignor_id: consignorId,
    p_schedule: schedule,
    p_proof_path: proofPath,
    p_note: note,
  })
  if (error) throw error
  return { amount: (data as { amount: number }).amount }
}

export async function receiptPhotoUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from("receipts").createSignedUrl(path, 60 * 10)
  return data?.signedUrl ?? null
}
