import type { ReactNode } from "react"
import { CircleAlert, Inbox, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Props = {
  kind: "loading" | "empty" | "error"
  children: ReactNode
  /** Tombol "Coba lagi" untuk galat. */
  onRetry?: () => void
  /** Aksi yang mengisi keadaan kosong. */
  action?: ReactNode
  className?: string
}

/**
 * Keadaan memuat, kosong, dan galat yang seragam di semua halaman.
 * Ikon selalu disertai kalimat; warna tidak berdiri sendiri.
 */
export function StateMessage({ kind, children, onRetry, action, className }: Props) {
  if (kind === "loading") {
    return (
      <p role="status" className={cn("flex items-center gap-2 py-2 text-body text-ink-muted", className)}>
        <LoaderCircle className="size-[1.25em] shrink-0 animate-spin" aria-hidden />
        {children}
      </p>
    )
  }

  const Icon = kind === "error" ? CircleAlert : Inbox
  return (
    <div
      role={kind === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-start gap-3 rounded-[14px] border p-4 md:p-5",
        kind === "error" ? "border-error/40 bg-card" : "border-dashed border-leader bg-card/60",
        className,
      )}
    >
      <p className="flex items-start gap-2.5 text-body">
        <Icon
          className={cn("mt-0.5 size-[1.25em] shrink-0", kind === "error" ? "text-error" : "text-ink-muted")}
          aria-hidden
        />
        <span className={kind === "error" ? "text-ink" : "text-ink-muted"}>{children}</span>
      </p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
      {action}
    </div>
  )
}
