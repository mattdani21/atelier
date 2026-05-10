"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export function AddToCartButton({ variantId }: { variantId: string }) {
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const router = useRouter()

  async function addToCart() {
    setAdding(true)
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workVariantId: variantId, quantity: 1 }),
      })

      if (res.status === 401) {
        router.push("/sign-in?callbackUrl=" + window.location.pathname)
        return
      }

      if (res.status === 409) {
        // P0.1: Different maker — ask user to confirm new order
        const data = await res.json()
        if (data.conflict === "different_maker") {
          const confirmed = window.confirm(data.message)
          if (confirmed) {
            // Retry with forceSingleMaker flag
            const retry = await fetch("/api/cart", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ workVariantId: variantId, quantity: 1, forceSingleMaker: true }),
            })
            if (retry.ok) {
              setAdded(true)
              setTimeout(() => setAdded(false), 2000)
              router.refresh()
            }
          }
        }
        setAdding(false)
        return
      }

      if (res.ok) {
        setAdded(true)
        setTimeout(() => setAdded(false), 2000)
        router.refresh()
      }
    } finally {
      setAdding(false)
    }
  }

  return (
    <button
      onClick={addToCart}
      disabled={adding}
      className={`w-full mt-4 px-6 py-3 text-sm tracking-wider uppercase transition-colors border ${
        added
          ? "border-foreground bg-foreground text-background"
          : "border-foreground hover:bg-foreground hover:text-background"
      } disabled:opacity-50`}
    >
      {adding ? "Adding…" : added ? "Added ✓" : "Add to cart"}
    </button>
  )
}
