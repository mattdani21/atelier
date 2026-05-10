"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"

export function SignInForm() {
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    await signIn("resend", { email, redirect: false })
    setSent(true)
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="text-center max-w-sm">
        <p className="text-lg leading-relaxed">
          Check your email. We sent a magic link to{" "}
          <span className="font-medium">{email}</span>.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
      <input
        type="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        className="w-full border border-border bg-transparent px-4 py-3 text-base placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full border border-foreground px-4 py-3 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
      >
        {loading ? "Sending link…" : "Send magic link"}
      </button>
    </form>
  )
}
