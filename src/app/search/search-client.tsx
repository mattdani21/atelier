"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { formatCurrency } from "@/lib/utils"

interface WorkResult {
  id: string
  slug: string
  title: string
  editionKind: string
  leadTimeDays: number
  maker: { slug: string; region: string; craftCategory: string; tier: string }
  variants: { priceMinor: number }[]
  media: { url: string }[]
}

export function SearchClient({ categories }: { categories: readonly string[] }) {
  const [query, setQuery] = useState("")
  const [craft, setCraft] = useState("")
  const [minPrice, setMinPrice] = useState("")
  const [maxPrice, setMaxPrice] = useState("")
  const [sort, setSort] = useState("newest")
  const [results, setResults] = useState<WorkResult[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)

  const search = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (query) params.set("q", query)
    if (craft) params.set("craft", craft)
    if (minPrice) params.set("minPrice", minPrice)
    if (maxPrice) params.set("maxPrice", maxPrice)
    if (sort) params.set("sort", sort)

    try {
      const res = await fetch(`/api/search?${params}`)
      const data = await res.json()
      setResults(data.works || [])
      setTotal(data.total || 0)
    } finally {
      setLoading(false)
    }
  }, [query, craft, minPrice, maxPrice, sort])

  useEffect(() => { search() }, [search])

  return (
    <div className="flex flex-col md:flex-row gap-8">
      {/* Filters */}
      <aside className="w-full md:w-56 flex-shrink-0 space-y-6">
        <div>
          <input
            type="text"
            placeholder="Search works…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full border border-border bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">Craft</label>
          <select
            value={craft}
            onChange={(e) => setCraft(e.target.value)}
            className="w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground"
          >
            <option value="">All crafts</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">Price</label>
          <div className="flex gap-2">
            <input
              type="number"
              placeholder="Min"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-full border border-border bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground"
            />
            <span className="text-muted-foreground self-center">—</span>
            <input
              type="number"
              placeholder="Max"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full border border-border bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-2">Sort</label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-foreground"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
          </select>
        </div>
      </aside>

      {/* Results */}
      <div className="flex-1">
        <p className="text-sm text-muted-foreground mb-6">
          {total} work{total !== 1 ? "s" : ""} found
        </p>

        {loading ? (
          <div className="text-muted-foreground">Searching…</div>
        ) : results.length === 0 ? (
          <div className="border border-border p-12 text-center">
            <p className="text-muted-foreground">No works found. Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((work) => (
              <Link key={work.id} href={`/works/${work.slug}`} className="group">
                <div className="aspect-[4/5] bg-surface-raised border border-border overflow-hidden mb-3">
                  {work.media[0] ? (
                    <img
                      src={work.media[0].url}
                      alt={work.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">No image</div>
                  )}
                </div>
                <h3 className="font-medium group-hover:text-accent transition-colors">{work.title}</h3>
                <p className="text-sm text-muted-foreground">
                  by {work.maker.slug.replace(/-/g, " ")}
                  {work.variants[0] && ` · ${formatCurrency(work.variants[0].priceMinor)}`}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
