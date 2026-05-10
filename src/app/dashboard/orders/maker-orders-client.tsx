"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { formatCurrency } from "@/lib/utils"

interface OrderItem {
  id: string
  priceMinor: number
  leadTimeDays: number
  progressPhotos: string[]
  order: {
    id: string
    status: string
    createdAt: string
    collector: { user: { email: string } }
  }
  variant: {
    work: {
      title: string
      slug: string
      media: { url: string }[]
    }
  }
}

export function MakerOrdersClient({ items }: { items: OrderItem[] }) {
  const router = useRouter()
  const [updating, setUpdating] = useState<string | null>(null)

  async function addProgressPhoto(orderItemId: string, url: string) {
    setUpdating(orderItemId)
    await fetch(`/api/orders/${orderItemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderItemId, progressPhotoUrl: url }),
    })
    setUpdating(null)
    router.refresh()
  }

  async function markShipped(orderItemId: string) {
    const tracking = prompt("Tracking number:")
    const carrier = prompt("Carrier (e.g., UPS, FedEx, USPS):") || "other"
    if (!tracking) return

    setUpdating(orderItemId)
    await fetch(`/api/orders/${orderItemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderItemId, status: "SHIPPED", trackingNumber: tracking, carrier }),
    })
    setUpdating(null)
    router.refresh()
  }

  if (items.length === 0) {
    return (
      <div className="border border-border p-12 text-center">
        <p className="text-muted-foreground">No orders yet. When someone purchases your work, it will appear here.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={item.id} className="border border-border p-5">
          <div className="flex gap-4">
            <div className="w-16 h-16 bg-surface-raised border border-border flex-shrink-0 overflow-hidden">
              {item.variant.work.media[0] && (
                <img
                  src={item.variant.work.media[0].url}
                  alt={item.variant.work.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="flex-1">
              <p className="font-medium">{item.variant.work.title}</p>
              <p className="text-sm text-muted-foreground">
                {formatCurrency(item.priceMinor)} · Lead: {item.leadTimeDays} days
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Order {item.order.id.slice(-8).toUpperCase()} · {new Date(item.order.createdAt).toLocaleDateString()}
              </p>
              <p className="text-xs text-muted-foreground">
                Collector: {item.order.collector.user.email}
              </p>

              {item.progressPhotos?.length > 0 && (
                <div className="flex gap-2 mt-2">
                  {item.progressPhotos.map((url, i) => (
                    <div key={i} className="w-16 h-16 bg-surface-raised border border-border overflow-hidden">
                      <img src={url} alt={`Progress ${i + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 mt-4 pt-4 border-t border-border">
            <button
              onClick={() => {
                const url = prompt("Photo URL:")
                if (url) addProgressPhoto(item.id, url)
              }}
              disabled={!!updating}
              className="border border-border px-4 py-2 text-sm hover:bg-surface-raised transition-colors disabled:opacity-50"
            >
              {updating === item.id ? "…" : "Add progress photo"}
            </button>
            <button
              onClick={() => markShipped(item.id)}
              disabled={!!updating || item.order.status === "SHIPPED" || item.order.status === "DELIVERED"}
              className="border border-foreground px-4 py-2 text-sm uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
            >
              Mark shipped
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
