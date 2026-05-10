"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

const featureKinds = [
  { value: "MAKER_OF_THE_MONTH", label: "Maker of the Month" },
  { value: "DISPATCH", label: "Dispatch" },
  { value: "EDITORIAL", label: "Editorial Spotlight" },
]

export function FeaturesConsole({ features, makers }: { features: any[]; makers: any[] }) {
  const router = useRouter()
  const [creating, setCreating] = useState(false)

  async function createFeature(form: FormData) {
    setCreating(true)
    await fetch("/api/admin/features", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: form.get("kind"),
        targetId: form.get("targetId") || undefined,
        scheduledFor: form.get("scheduledFor") || undefined,
      }),
    })
    setCreating(false)
    router.refresh()
  }

  async function publish(id: string) {
    await fetch("/api/admin/features", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    })
    router.refresh()
  }

  return (
    <div className="space-y-8">
      <form action={createFeature} className="border border-border p-6 space-y-4">
        <h2 className="text-lg font-medium">New Feature</h2>
        <div className="grid grid-cols-3 gap-4">
          <select name="kind" required
            className="border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground">
            <option value="">Type...</option>
            {featureKinds.map((k) => (
              <option key={k.value} value={k.value}>{k.label}</option>
            ))}
          </select>
          <select name="targetId"
            className="border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground">
            <option value="">Target (optional)</option>
            {makers.map((m: any) => (
              <option key={m.id} value={m.id}>{m.slug.replace(/-/g, " ")}</option>
            ))}
          </select>
          <input name="scheduledFor" type="date"
            className="border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground" />
        </div>
        <button type="submit" disabled={creating}
          className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50">
          {creating ? "Creating..." : "Create Feature"}
        </button>
      </form>

      <div className="space-y-2">
        {features.map((f) => (
          <div key={f.id} className="border border-border px-5 py-3 flex items-center justify-between text-sm">
            <div>
              <span className="font-medium">{featureKinds.find((k) => k.value === f.kind)?.label || f.kind}</span>
              {f.scheduledFor && <span className="ml-2 text-muted-foreground">Scheduled: {new Date(f.scheduledFor).toLocaleDateString()}</span>}
              {f.publishedAt && <span className="ml-2 text-xs uppercase text-foreground">Published</span>}
            </div>
            {!f.publishedAt && (
              <button onClick={() => publish(f.id)}
                className="bg-foreground text-background px-3 py-1.5 text-xs uppercase hover:opacity-90">Publish</button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
