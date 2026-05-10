"use client"

import { useRouter } from "next/navigation"

interface Testimonial {
  id: string
  body: string
  createdAt: string
  maker: { slug: string }
  collector: { publicHandle: string | null }
}

export function TestimonialQueue({ testimonials }: { testimonials: Testimonial[] }) {
  const router = useRouter()

  async function moderate(id: string, action: "approve" | "reject") {
    await fetch("/api/admin/testimonials", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testimonialId: id, action }),
    })
    router.refresh()
  }

  if (testimonials.length === 0) {
    return (
      <div className="border border-border p-12 text-center">
        <p className="text-muted-foreground">No testimonials pending.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {testimonials.map((t) => (
        <div key={t.id} className="border border-border p-5">
          <div className="flex justify-between items-start mb-3">
            <div>
              <p className="text-sm text-muted-foreground">
                For{" "}
                <span className="text-foreground capitalize">
                  {t.maker.slug.replace(/-/g, " ")}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                By {t.collector.publicHandle || "Anonymous"} ·{" "}
                {new Date(t.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
          <p className="text-sm leading-relaxed border-l-2 border-border pl-4">
            &ldquo;{t.body}&rdquo;
          </p>
          <div className="flex gap-3 mt-4">
            <button
              onClick={() => moderate(t.id, "approve")}
              className="bg-foreground text-background px-4 py-2 text-xs uppercase hover:opacity-90"
            >
              Approve
            </button>
            <button
              onClick={() => moderate(t.id, "reject")}
              className="border border-border px-4 py-2 text-xs uppercase hover:bg-surface-raised"
            >
              Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
