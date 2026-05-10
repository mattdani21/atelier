"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

interface Maker {
  id: string; slug: string; craftCategory?: string | null
}

export function CommissionForm({
  selectedMaker, makers,
}: {
  selectedMaker: Maker | null; makers: Maker[] | null
}) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refUrls, setRefUrls] = useState("")

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const form = new FormData(e.currentTarget)
    const data = {
      makerId: selectedMaker?.id || form.get("makerId"),
      brief: form.get("brief"),
      budgetBand: form.get("budgetBand") || undefined,
      referenceUrls: refUrls.split("\n").map((u) => u.trim()).filter(Boolean),
    }

    try {
      const res = await fetch("/api/commissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to submit")
      }

      const { commission } = await res.json()
      router.push(`/commissions/${commission.id}`)
      router.refresh()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <div className="border border-destructive p-4 text-sm text-destructive">{error}</div>}

      {!selectedMaker && makers && (
        <div>
          <label className="block text-sm font-medium mb-2">Maker</label>
          <select name="makerId" required
            className="w-full border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground">
            <option value="">Select a maker…</option>
            {makers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.slug.replace(/-/g, " ")}
                {m.craftCategory ? ` (${m.craftCategory.replace(/_/g, " ")})` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedMaker && (
        <p className="text-sm text-muted-foreground">
          Commissioning{" "}
          <span className="text-foreground capitalize">{selectedMaker.slug.replace(/-/g, " ")}</span>
        </p>
      )}

      <div>
        <label className="block text-sm font-medium mb-2">Describe what you&apos;d like</label>
        <textarea name="brief" required rows={6}
          placeholder="Describe the piece you'd like made — dimensions, materials, style, inspiration, timeline…"
          className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground resize-y" />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Reference images (optional, one URL per line)</label>
        <textarea value={refUrls} onChange={(e) => setRefUrls(e.target.value)} rows={3}
          placeholder="https://example.com/reference-image.jpg"
          className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground resize-y" />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Budget range (optional)</label>
        <input name="budgetBand"
          placeholder="e.g. $500–1,000"
          className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground" />
      </div>

      <button type="submit" disabled={submitting}
        className="w-full border border-foreground px-6 py-4 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50">
        {submitting ? "Submitting…" : "Submit Brief"}
      </button>
    </form>
  )
}
