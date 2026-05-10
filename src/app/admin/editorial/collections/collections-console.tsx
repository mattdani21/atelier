"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

interface Collection {
  id: string; slug: string; title: string; copy?: string; heroMediaUrl?: string; publishedAt?: string
  _count: { items: number }
  items: { id: string; position: number; caption?: string; work: { title: string; slug: string } }[]
}

interface Work { id: string; title: string; slug: string; maker: { slug: string } }

export function CollectionsConsole({
  collections, availableWorks,
}: {
  collections: Collection[]; availableWorks: Work[]
}) {
  const router = useRouter()
  const [creating, setCreating] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  async function createCollection(form: FormData) {
    setCreating(true)
    const title = form.get("title") as string
    const copy = form.get("copy") as string
    await fetch("/api/admin/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, copy: copy || undefined }),
    })
    setCreating(false)
    router.refresh()
  }

  async function addWork(collectionSlug: string, workId: string) {
    await fetch(`/api/admin/collections/${collectionSlug}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workId }),
    })
    router.refresh()
  }

  async function removeWork(collectionSlug: string, itemId: string) {
    await fetch(`/api/admin/collections/${collectionSlug}/items?id=${itemId}`, { method: "DELETE" })
    router.refresh()
  }

  async function publish(collectionSlug: string) {
    await fetch(`/api/admin/collections/${collectionSlug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publishedAt: new Date().toISOString() }),
    })
    router.refresh()
  }

  async function unpublish(collectionSlug: string) {
    await fetch(`/api/admin/collections/${collectionSlug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publishedAt: null }),
    })
    router.refresh()
  }

  return (
    <div className="space-y-8">
      {/* Create form */}
      <form action={createCollection} className="border border-border p-6 space-y-4">
        <h2 className="text-lg font-medium">New Collection</h2>
        <input name="title" placeholder="Collection title" required
          className="w-full border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground" />
        <textarea name="copy" placeholder="Curator copy (optional)" rows={2}
          className="w-full border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground resize-y" />
        <button type="submit" disabled={creating}
          className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50">
          {creating ? "Creating..." : "Create Collection"}
        </button>
      </form>

      {/* Collections list */}
      {collections.map((col) => {
        const isOpen = expanded === col.id
        return (
          <div key={col.id} className="border border-border">
            <button onClick={() => setExpanded(isOpen ? null : col.id)}
              className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-surface-raised transition-colors">
              <div>
                <span className="font-medium">{col.title}</span>
                <span className="ml-3 text-sm text-muted-foreground">{col._count.items} works</span>
                {col.publishedAt && <span className="ml-2 text-xs uppercase text-foreground">Published</span>}
              </div>
              <span className="text-xs text-muted-foreground">
                /collections/{col.slug}
              </span>
            </button>

            {isOpen && (
              <div className="px-6 py-4 border-t border-border space-y-4">
                {/* Current items */}
                {col.items.length > 0 && (
                  <div className="space-y-2">
                    {col.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-sm border border-border px-3 py-2">
                        <span>{item.work.title}</span>
                        <button onClick={() => removeWork(col.slug, item.id)}
                          className="text-xs text-muted-foreground hover:text-destructive">Remove</button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add work */}
                <div className="flex gap-2">
                  <select id={`add-${col.id}`}
                    className="flex-1 border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground">
                    <option value="">Add a work...</option>
                    {availableWorks.map((w) => (
                      <option key={w.id} value={w.id}>{w.title} — by {w.maker.slug}</option>
                    ))}
                  </select>
                  <button onClick={() => {
                    const sel = document.getElementById(`add-${col.id}`) as HTMLSelectElement
                    if (sel.value) addWork(col.slug, sel.value)
                  }}
                    className="border border-border px-4 py-2 text-xs uppercase hover:bg-surface-raised">Add</button>
                </div>

                {/* Publish controls */}
                <div className="flex gap-3 pt-2 border-t border-border">
                  {col.publishedAt ? (
                    <button onClick={() => unpublish(col.slug)}
                      className="border border-border px-4 py-2 text-xs uppercase hover:bg-surface-raised">Unpublish</button>
                  ) : (
                    <button onClick={() => publish(col.slug)}
                      className="bg-foreground text-background px-4 py-2 text-xs uppercase hover:opacity-90">Publish</button>
                  )}
                  <a href={`/collections/${col.slug}`} target="_blank"
                    className="border border-border px-4 py-2 text-xs uppercase hover:bg-surface-raised">View</a>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
