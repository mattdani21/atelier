import Link from "next/link"

export default function AdminEditorialPage() {
  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-3xl mb-8">Editorial</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/admin/editorial/collections"
            className="border border-border p-6 hover:border-foreground transition-colors"
          >
            <h2 className="text-lg font-medium mb-2">Collections</h2>
            <p className="text-sm text-muted-foreground">
              Curated sets of works — hand-picked by curators, each with their own URL.
            </p>
          </Link>

          <Link
            href="/admin/editorial/stories"
            className="border border-border p-6 hover:border-foreground transition-colors"
          >
            <h2 className="text-lg font-medium mb-2">Stories</h2>
            <p className="text-sm text-muted-foreground">
              Long-form features on makers, techniques, and regions.
            </p>
          </Link>

          <Link
            href="/admin/editorial/features"
            className="border border-border p-6 hover:border-foreground transition-colors"
          >
            <h2 className="text-lg font-medium mb-2">Features</h2>
            <p className="text-sm text-muted-foreground">
              Maker of the month, dispatches, and editorial spotlights.
            </p>
          </Link>
        </div>
      </div>
    </main>
  )
}
