import type { ReactNode } from "react"

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-2">
      <h1 className="text-title font-semibold">{title}</h1>
      {children && <p className="text-body text-ink-muted">{children}</p>}
    </header>
  )
}
