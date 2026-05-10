"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { formatCurrency, formatLeadTime } from "@/lib/utils"

interface CartItem {
  id: string
  quantity: number
  variant: {
    id: string
    priceMinor: number
    work: {
      title: string
      slug: string
      leadTimeDays: number
      editionKind: string
      maker: { slug: string }
      media: { url: string }[]
    }
  }
}

export function CartClient({ items: initialItems }: { items: CartItem[] }) {
  const [items, setItems] = useState(initialItems)
  const [checkingOut, setCheckingOut] = useState(false)
  const router = useRouter()

  const total = items.reduce((sum, item) => sum + item.variant.priceMinor * item.quantity, 0)

  async function updateQuantity(cartItemId: string, newQty: number) {
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cartItemId, quantity: newQty }),
    })

    if (newQty < 1) {
      setItems(items.filter((i) => i.id !== cartItemId))
    } else {
      setItems(items.map((i) => (i.id === cartItemId ? { ...i, quantity: newQty } : i)))
    }
    router.refresh()
  }

  async function removeItem(cartItemId: string) {
    await fetch(`/api/cart?id=${cartItemId}`, { method: "DELETE" })
    setItems(items.filter((i) => i.id !== cartItemId))
    router.refresh()
  }

  async function checkout() {
    setCheckingOut(true)
    try {
      const res = await fetch("/api/checkout", { method: "POST" })
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
      }
    } finally {
      setCheckingOut(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="border border-border p-12 text-center">
        <p className="text-lg text-muted-foreground mb-4">Your cart is empty.</p>
        <Link
          href="/makers"
          className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors inline-block"
        >
          Browse makers
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="space-y-4 mb-8">
        {items.map((item) => (
          <div key={item.id} className="border border-border flex gap-4 p-4">
            <div className="w-20 h-20 bg-surface-raised border border-border flex-shrink-0 overflow-hidden">
              {item.variant.work.media[0] && (
                <img
                  src={item.variant.work.media[0].url}
                  alt={item.variant.work.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <Link
                href={`/works/${item.variant.work.slug}`}
                className="font-medium hover:text-accent transition-colors"
              >
                {item.variant.work.title}
              </Link>
              <p className="text-sm text-muted-foreground">
                by{" "}
                <Link href={`/makers/${item.variant.work.maker.slug}`} className="hover:text-foreground">
                  {item.variant.work.maker.slug.replace(/-/g, " ")}
                </Link>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {formatLeadTime(item.variant.work.leadTimeDays)}
              </p>
            </div>

            <div className="flex flex-col items-end justify-between">
              <button
                onClick={() => removeItem(item.id)}
                className="text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                Remove
              </button>
              <div className="flex items-center gap-3">
                <select
                  value={item.quantity}
                  onChange={(e) => updateQuantity(item.id, parseInt(e.target.value))}
                  className="border border-border bg-transparent px-2 py-1 text-sm"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <span className="text-sm font-medium">
                  {formatCurrency(item.variant.priceMinor * item.quantity)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-border pt-6">
        <div className="flex justify-between items-center mb-6">
          <span className="text-lg font-medium">Total</span>
          <span className="text-lg">{formatCurrency(total)}</span>
        </div>
        <button
          onClick={checkout}
          disabled={checkingOut}
          className="w-full border border-foreground px-6 py-4 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
        >
          {checkingOut ? "Redirecting to checkout…" : "Checkout"}
        </button>
      </div>
    </div>
  )
}
