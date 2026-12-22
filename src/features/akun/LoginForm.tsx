import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toUserMessage } from "@/lib/errors"
import { signIn } from "./api"

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError("Isi email dan password.")
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await signIn(trimmedEmail, password)
    } catch (err) {
      setError(toUserMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <label className="flex flex-col gap-2">
        <span className="text-body font-medium">Email</span>
        <Input
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-body font-medium">Password</span>
        <Input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      )}
      <Button type="submit" disabled={submitting} className="mt-2 w-full">
        {submitting ? "Memeriksa…" : "Masuk"}
      </Button>
    </form>
  )
}
