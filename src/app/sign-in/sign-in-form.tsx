"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"

/**
 * Invite-gated magic-link sign-in (M2).
 *
 * The invite code is redeemed against the API first; the magic link is only
 * requested once redemption succeeds. Uninvited emails get a clear rejection
 * before any email is sent.
 */
export function SignInForm({ initialInvite }: { initialInvite?: string }) {
  const [email, setEmail] = useState("")
  const [inviteCode, setInviteCode] = useState(initialInvite ?? "")
  const [state, setState] = useState<"idle" | "redeeming" | "sent" | "error">("idle")
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setState("redeeming")
    setError(null)

    // Redeem the invite first — creates/upgrades the user so the magic-link
    // provider gate lets the email through.
    try {
      const res = await fetch("/api/invites/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: inviteCode, email }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "That invite code could not be redeemed.")
        setState("error")
        return
      }
    } catch {
      setError("Something went wrong. Please try again.")
      setState("error")
      return
    }

    // Invite accepted — request the magic link. (If the email provider fails,
    // the invite is still valid; the error page will surface it.)
    await signIn("resend", { email, redirect: false })
    setState("sent")
  }

  if (state === "sent") {
    return (
      <div className="text-center max-w-sm">
        <p className="text-lg leading-relaxed">
          Invite accepted. Check your email — we sent a magic link to{" "}
          <span className="font-medium">{email}</span>.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
      <div>
        <label className="text-xs text-muted-foreground uppercase tracking-wider">
          Invite code
        </label>
        <input
          type="text"
          placeholder="ATELIER-XXXXXXXX"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value)}
          required
          className="mt-1 w-full border border-border bg-transparent px-4 py-3 text-base placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors"
        />
      </div>
      <div>
        <label className="text-xs text-muted-foreground uppercase tracking-wider">
          Email
        </label>
        <input
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="mt-1 w-full border border-border bg-transparent px-4 py-3 text-base placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors"
        />
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button
        type="submit"
        disabled={state === "redeeming"}
        className="w-full border border-foreground px-4 py-3 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
      >
        {state === "redeeming" ? "Checking invite…" : "Send magic link"}
      </button>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Atelier is invite-only. Need a code? Ask a maker or collector you know.
      </p>
    </form>
  )
}
