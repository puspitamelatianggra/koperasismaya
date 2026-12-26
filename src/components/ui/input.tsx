import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-12 w-full min-w-0 rounded-[10px] border border-input bg-card px-3 py-1 text-[1rem] text-ink transition-colors selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-caption file:font-semibold file:text-foreground placeholder:text-ink-muted disabled:cursor-not-allowed disabled:bg-page disabled:opacity-60",
        "hover:border-ink focus-visible:border-primary focus-visible:outline-offset-0",
        "aria-invalid:border-destructive aria-invalid:border-2",
        className
      )}
      {...props}
    />
  )
}

export { Input }
