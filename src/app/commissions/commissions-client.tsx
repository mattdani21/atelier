"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

interface Commission {
  id: string; brief: string; status: string; budgetBand?: string
  totalMinor?: number; createdAt: string
  maker?: { slug: string }
  collector?: { publicHandle: string | null }
}

export function CommissionsClient() {
  const [commissions, setCommissions] = useState<Commission[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<"collector" | "maker">("collector")

  useEffect(() => {
    fetch(`/api/commissions?role=${view}`)
      .then((r) => r.json())
      .then((d) => setCommissions(d.commissions || []))
      .finally(() => setLoading(false))
  }, [view])

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl">Commissions</h1>
        <div className="flex gap-2">
          <button onClick={() => setView("collector")}
            className={`px-4 py-2 text-sm border transition-colors ${view === "collector" ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"}`}>
            As collector
          </button>
          <button onClick={() => setView("maker")}
            className={`px-4 py-2 text-sm border transition-colors ${view === "maker" ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"}`}>
            As maker
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : commissions.length === 0 ? (
        <div className="border border-border p-12 text-center">
          <p className="text-muted-foreground mb-4">No commissions yet.</p>
          <Link href="/makers"
            className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors inline-block">
            Browse makers
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {commissions.map((c) => (
            <Link key={c.id} href={`/commissions/${c.id}`}
              className="block border border-border hover:border-foreground transition-colors p-5">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs text-muted-foreground uppercase">
                    {view === "maker" && c.collector?.publicHandle ? `From ${c.collector.publicHandle}` : ""}
                    {view === "collector" && c.maker ? `With ${c.maker.slug.replace(/-/g, " ")}` : ""}
                  </p>
                  <p className="text-sm mt-1 line-clamp-2">{c.brief.slice(0, 120)}</p>
                  {c.budgetBand && <p className="text-xs text-muted-foreground mt-1">{c.budgetBand}</p>}
                </div>
                <div className="text-right">
                  <span className={`text-xs uppercase ${
                    ["ACCEPTED", "IN_PROGRESS", "DELIVERED"].includes(c.status) ? "text-foreground" : "text-muted-foreground"
                  }`}>{c.status.replace(/_/g, " ")}</span>
                  {c.totalMinor && <p className="text-sm mt-1">${(c.totalMinor / 100).toFixed(0)}</p>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
