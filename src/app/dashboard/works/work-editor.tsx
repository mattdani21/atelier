"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { editionKinds } from "@/lib/validators/work"

interface WorkData {
  id?: string
  slug?: string
  title: string
  description?: string | null
  editionKind: string
  editionSize?: number | null
  leadTimeDays: number
  status: string
  variants?: any[]
  materials?: any[]
  media?: any[]
  processNotes?: any[]
}

export function WorkEditor({ work }: { work?: WorkData }) {
  const router = useRouter()
  const isNew = !work
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState(work?.status || "DRAFT")

  // Local state for inline editing of related entities
  const [variants, setVariants] = useState(work?.variants || [])
  const [materials, setMaterials] = useState(work?.materials || [])
  const [media, setMedia] = useState(work?.media || [])

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const form = new FormData(e.currentTarget)
    const data = {
      title: form.get("title"),
      description: form.get("description") || undefined,
      editionKind: form.get("editionKind"),
      editionSize: form.get("editionSize") ? parseInt(form.get("editionSize") as string) : undefined,
      leadTimeDays: parseInt(form.get("leadTimeDays") as string) || 14,
    }

    try {
      const res = await fetch("/api/works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to create")
      }

      const { work: created } = await res.json()
      router.push(`/dashboard/works/${created.slug}`)
      router.refresh()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setError(null)

    const form = new FormData(e.currentTarget)
    const data = {
      title: form.get("title"),
      description: form.get("description") || undefined,
      editionKind: form.get("editionKind"),
      editionSize: form.get("editionSize") ? parseInt(form.get("editionSize") as string) : undefined,
      leadTimeDays: parseInt(form.get("leadTimeDays") as string) || 14,
      status,
    }

    try {
      const res = await fetch(`/api/works/${work!.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || "Failed to update")
      }

      router.refresh()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function addVariant(form: FormData) {
    const data = {
      priceMinor: Math.round(parseFloat(form.get("price") as string) * 100),
      currency: "USD",
      stock: form.get("stock") ? parseInt(form.get("stock") as string) : 0,
      madeToOrder: form.get("madeToOrder") === "on",
    }

    const res = await fetch(`/api/works/${work!.slug}/variants`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    if (res.ok) {
      const { variant } = await res.json()
      setVariants([...variants, variant])
      router.refresh()
    }
  }

  async function addMaterial(form: FormData) {
    const data = {
      name: form.get("name") as string,
      origin: (form.get("origin") as string) || undefined,
    }

    const res = await fetch(`/api/works/${work!.slug}/materials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    if (res.ok) {
      const { material } = await res.json()
      setMaterials([...materials, material])
      router.refresh()
    }
  }

  async function addMediaUrl(form: FormData) {
    const data = {
      url: form.get("url") as string,
      kind: form.get("kind") as string || "PHOTO",
      altText: (form.get("altText") as string) || undefined,
    }

    const res = await fetch(`/api/works/${work!.slug}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    if (res.ok) {
      const { media: m } = await res.json()
      setMedia([...media, m])
      router.refresh()
    }
  }

  const handleSubmit = isNew ? handleCreate : handleUpdate

  return (
    <form onSubmit={handleSubmit} className="space-y-10 max-w-2xl">
      {error && (
        <div className="border border-destructive px-4 py-3 text-sm text-destructive">{error}</div>
      )}

      {/* Core fields */}
      <fieldset className="space-y-4">
        <legend className="text-lg font-medium mb-2">Details</legend>
        <FormField label="Title" name="title" required defaultValue={work?.title} />
        <FormField label="Description" name="description" type="textarea" defaultValue={work?.description} rows={4} />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Edition kind</label>
            <select
              name="editionKind"
              required
              defaultValue={work?.editionKind || "MADE_TO_ORDER"}
              className="w-full border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground transition-colors"
            >
              {editionKinds.map((k) => (
                <option key={k} value={k}>{k.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
          <FormField label="Edition size" name="editionSize" type="number" defaultValue={work?.editionSize} hint="Leave empty for open/made-to-order" />
        </div>

        <FormField label="Lead time (days)" name="leadTimeDays" type="number" defaultValue={work?.leadTimeDays || 14} />
      </fieldset>

      {/* Existing work: manage sub-entities */}
      {!isNew && (
        <>
          {/* Variants */}
          <fieldset className="space-y-4 border border-border p-6">
            <legend className="text-lg font-medium mb-2">Pricing &amp; Variants</legend>
            {variants.length > 0 && (
              <div className="space-y-2 mb-4">
                {variants.map((v: any) => (
                  <div key={v.id} className="flex justify-between items-center text-sm border border-border px-4 py-2">
                    <span>${(v.priceMinor / 100).toFixed(2)}</span>
                    <span className="text-muted-foreground">{v.madeToOrder ? "Made to order" : `Stock: ${v.stock}`}</span>
                  </div>
                ))}
              </div>
            )}
            <VariantForm onSubmit={addVariant} />
          </fieldset>

          {/* Materials */}
          <fieldset className="space-y-4 border border-border p-6">
            <legend className="text-lg font-medium mb-2">Materials</legend>
            {materials.length > 0 && (
              <div className="space-y-2 mb-4">
                {materials.map((m: any) => (
                  <div key={m.id} className="text-sm border border-border px-4 py-2">
                    <span>{m.name}</span>
                    {m.origin && <span className="text-muted-foreground ml-2">— {m.origin}</span>}
                  </div>
                ))}
              </div>
            )}
            <MaterialForm onSubmit={addMaterial} />
          </fieldset>

          {/* Media */}
          <fieldset className="space-y-4 border border-border p-6">
            <legend className="text-lg font-medium mb-2">Media</legend>
            {media.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mb-4">
                {media.map((m: any) => (
                  <div key={m.id} className="aspect-square bg-surface-raised border border-border overflow-hidden">
                    <img src={m.url} alt={m.altText || ""} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
            <MediaForm onSubmit={addMediaUrl} />
          </fieldset>

          {/* Publish / Archive */}
          <div className="border border-border p-6">
            <label className="block text-sm font-medium mb-2">Status</label>
            <div className="flex gap-3">
              {["DRAFT", "PUBLISHED", "ARCHIVED"].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`px-4 py-2 text-sm border transition-colors ${
                    status === s
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:border-foreground"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full border border-foreground px-6 py-4 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50"
      >
        {saving ? "Saving…" : isNew ? "Create Work" : "Update Work"}
      </button>
    </form>
  )
}

// Inline sub-forms
function VariantForm({ onSubmit }: { onSubmit: (f: FormData) => Promise<void> }) {
  return (
    <form action={onSubmit} className="grid grid-cols-3 gap-3 items-end">
      <div>
        <label className="block text-xs text-muted-foreground mb-1">Price (USD)</label>
        <input name="price" type="number" step="0.01" min="0" required className="w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground" />
      </div>
      <div>
        <label className="block text-xs text-muted-foreground mb-1">Stock</label>
        <input name="stock" type="number" min="0" className="w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground" />
      </div>
      <div className="flex items-end gap-2">
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" name="madeToOrder" defaultChecked />
          Made to order
        </label>
        <button type="submit" className="border border-border px-3 py-2 text-xs uppercase hover:bg-surface-raised">Add</button>
      </div>
    </form>
  )
}

function MaterialForm({ onSubmit }: { onSubmit: (f: FormData) => Promise<void> }) {
  return (
    <form action={onSubmit} className="flex gap-3 items-end">
      <div className="flex-1">
        <label className="block text-xs text-muted-foreground mb-1">Material name</label>
        <input name="name" required className="w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground" />
      </div>
      <div>
        <label className="block text-xs text-muted-foreground mb-1">Origin</label>
        <input name="origin" className="w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground" />
      </div>
      <button type="submit" className="border border-border px-3 py-2 text-xs uppercase hover:bg-surface-raised">Add</button>
    </form>
  )
}

function MediaForm({ onSubmit }: { onSubmit: (f: FormData) => Promise<void> }) {
  return (
    <form action={onSubmit} className="flex gap-3 items-end">
      <div className="flex-1">
        <label className="block text-xs text-muted-foreground mb-1">Image URL</label>
        <input name="url" type="url" required className="w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground" />
      </div>
      <div>
        <label className="block text-xs text-muted-foreground mb-1">Type</label>
        <select name="kind" className="border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground">
          <option value="PHOTO">Photo</option>
          <option value="VIDEO">Video</option>
          <option value="THREE_SIXTY">360°</option>
        </select>
      </div>
      <button type="submit" className="border border-border px-3 py-2 text-xs uppercase hover:bg-surface-raised">Add</button>
    </form>
  )
}

function FormField({
  label, name, type = "text", required, defaultValue, hint, rows = 3,
}: {
  label: string; name: string; type?: string; required?: boolean; defaultValue?: any; hint?: string; rows?: number
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium mb-2">{label}{required && " *"}</label>
      {type === "textarea" ? (
        <textarea id={name} name={name} rows={rows} defaultValue={defaultValue || ""} required={required}
          className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors resize-y" />
      ) : (
        <input id={name} name={name} type={type} defaultValue={defaultValue || ""} required={required}
          className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors" />
      )}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
