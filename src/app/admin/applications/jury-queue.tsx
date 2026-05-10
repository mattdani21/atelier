"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

interface Application {
  id: string
  payload: any
  status: string
  createdAt: string
  maker: { id: string; slug: string }
}

export function JuryQueue({ applications }: { applications: Application[] }) {
  const router = useRouter()
  const [expanded, setExpanded] = useState<string | null>(null)
  const [deciding, setDeciding] = useState<string | null>(null)
  const [notes, setNotes] = useState("")

  async function review(id: string, decision: "ADMITTED" | "DECLINED") {
    setDeciding(id)
    try {
      await fetch(`/api/admin/applications/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, juryNotes: notes }),
      })
      router.refresh()
    } finally {
      setDeciding(null)
      setNotes("")
    }
  }

  if (applications.length === 0) {
    return (
      <div className="border border-border p-12 text-center">
        <p className="text-lg text-muted-foreground">No applications pending review.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {applications.map((app) => {
        const data = app.payload as Record<string, any>
        const isOpen = expanded === app.id

        return (
          <div key={app.id} className="border border-border">
            <button
              onClick={() => setExpanded(isOpen ? null : app.id)}
              className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-surface-raised transition-colors"
            >
              <div>
                <span className="font-medium">{data.fullName || data.workshopName || "Unknown"}</span>
                <span className="ml-3 text-sm text-muted-foreground">
                  {data.craftCategory?.replace(/_/g, " ")}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                {new Date(app.createdAt).toLocaleDateString()}
              </span>
            </button>

            {isOpen && (
              <div className="px-6 py-6 border-t border-border space-y-4">
                {/* Application details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <Field label="Email" value={data.email} />
                  <Field label="Workshop" value={data.workshopName} />
                  <Field label="Pricing" value={data.pricingRange} />
                  <Field label="Website" value={data.websiteUrl} />
                  <Field label="Instagram" value={data.instagramHandle} />
                </div>

                <div className="space-y-3">
                  <DetailBlock label="Craft Description" text={data.craftDescription} />
                  <DetailBlock label="Materials Statement" text={data.materialsStatement} />
                  <DetailBlock label="Why Atelier" text={data.whyAtelier} />
                  {data.existingMarketplaces && (
                    <DetailBlock label="Existing Marketplaces" text={data.existingMarketplaces} />
                  )}
                </div>

                {data.workImageUrls?.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">Work Samples ({data.workImageUrls.length})</p>
                    <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                      {data.workImageUrls.map((url: string, i: number) => (
                        <div key={i} className="aspect-square bg-surface-raised border border-border overflow-hidden">
                          <img
                            src={url}
                            alt={`Work sample ${i + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = "none" }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Decision */}
                <div className="border-t border-border pt-4 space-y-3">
                  <textarea
                    placeholder="Jury notes (optional)"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors resize-y"
                  />
                  <div className="flex gap-3">
                    <button
                      onClick={() => review(app.id, "ADMITTED")}
                      disabled={!!deciding}
                      className="flex-1 bg-foreground text-background px-4 py-3 text-sm tracking-wider uppercase hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      {deciding === app.id ? "…" : "Admit"}
                    </button>
                    <button
                      onClick={() => review(app.id, "DECLINED")}
                      disabled={!!deciding}
                      className="flex-1 border border-border px-4 py-3 text-sm tracking-wider uppercase hover:bg-surface-raised transition-colors disabled:opacity-50"
                    >
                      {deciding === app.id ? "…" : "Decline"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Field({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <div>
      <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
      <p className="mt-0.5">{value}</p>
    </div>
  )
}

function DetailBlock({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
      <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{text}</p>
    </div>
  )
}
