"use client"

import { useState } from "react"

export function StripeConnectButton({
  onboarded,
  makerSlug,
}: {
  onboarded: boolean
  makerSlug: string
}) {
  const [loading, setLoading] = useState(false)

  async function startOnboarding() {
    setLoading(true)
    try {
      const res = await fetch("/api/stripe/connect/onboard", { method: "POST" })
      const data = await res.json()

      if (data.url) {
        window.location.href = data.url
      }
    } finally {
      setLoading(false)
    }
  }

  if (onboarded) {
    return (
      <div className="bg-surface-raised px-4 py-3 text-sm">
        ✓ Connected to Stripe
      </div>
    )
  }

  return (
    <button
      onClick={startOnboarding}
      disabled={loading}
      className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
    >
      {loading ? "Redirecting…" : "Set up Stripe Connect"}
    </button>
  )
}
