"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export function StoriesConsole({ stories, makers }: { stories: any[]; makers: any[] }) {
  const router = useRouter()
  const [creating, setCreating] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)

  async function createStory(form: FormData) {
    setCreating(true)
    await fetch("/api/admin/stories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        bodyMarkdown: form.get("bodyMarkdown"),
        heroMediaUrl: form.get("heroMediaUrl") || undefined,
        makerId: form.get("makerId") || undefined,
      }),
    })
    setCreating(false)
    router.refresh()
  }

  async function publish(slug: string) {
    await fetch(`/api/admin/stories/${slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publishedAt: new Date().toISOString() }),
    })
    router.refresh()
  }

  async function unpublish(slug: string) {
    await fetch(`/api/admin/stories/${slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publishedAt: null }),
    })
    router.refresh()
  }

  return (
    <div className="space-y-8">
      {/* Create form */}
      <form action={createStory} className="border border-border p-6 space-y-4">
        <h2 className="text-lg font-medium">New Story</h2>
        <input name="title" placeholder="Story title" required
          className="w-full border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground" />
        <select name="makerId"
          className="w-full border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground">
          <option value="">Attach to maker (optional)</option>
          {makers.map((m: any) => (
            <option key={m.id} value={m.id}>{m.slug.replace(/-/g, " ")}</option>
          ))}
        </select>
        <input name="heroMediaUrl" placeholder="Hero image URL (optional)"
          className="w-full border border-border bg-transparent px-4 py-3 text-sm focus:outline-none focus:border-foreground" />
        <textarea name="bodyMarkdown" placeholder="Story body (Markdown)" rows={10} required
          className="w-full border border-border bg-transparent px-4 py-3 text-sm font-mono focus:outline-none focus:border-foreground resize-y" />
        <button type="submit" disabled={creating}
          className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors disabled:opacity-50">
          {creating ? "Creating..." : "Create Story"}
        </button>
      </form>

      {/* Stories list */}
      {stories.map((story) => {
        const isOpen = expanded === story.id
        return (
          <div key={story.id} className="border border-border">
            <button onClick={() => setExpanded(isOpen ? null : story.id)}
              className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-surface-raised transition-colors">
              <div>
                <span className="font-medium">{story.title}</span>
                {story.maker && <span className="ml-2 text-sm text-muted-foreground">— {story.maker.slug}</span>}
                {story.publishedAt && <span className="ml-2 text-xs uppercase text-foreground">Published</span>}
              </div>
              <span className="text-xs text-muted-foreground">
                /stories/{story.slug}
              </span>
            </button>

            {isOpen && (
              <div className="px-6 py-4 border-t border-border space-y-3">
                <p className="text-xs text-muted-foreground">
                  {story.bodyMarkdown.split(" ").slice(0, 30).join(" ")}...
                </p>
                <div className="flex gap-3 pt-2 border-t border-border">
                  {story.publishedAt ? (
                    <button onClick={() => unpublish(story.slug)}
                      className="border border-border px-4 py-2 text-xs uppercase hover:bg-surface-raised">Unpublish</button>
                  ) : (
                    <button onClick={() => publish(story.slug)}
                      className="bg-foreground text-background px-4 py-2 text-xs uppercase hover:opacity-90">Publish</button>
                  )}
                  <a href={`/stories/${story.slug}`} target="_blank"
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
