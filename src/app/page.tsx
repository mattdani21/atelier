import { prisma } from "@/lib/prisma"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function Home() {
  const [featuredMakers, recentWorks] = await Promise.all([
    prisma.maker.findMany({
      where: { status: "LIVE" },
      include: {
        _count: { select: { works: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.work.findMany({
      where: { status: "PUBLISHED", maker: { status: "LIVE" } },
      include: {
        maker: { select: { slug: true } },
        variants: { take: 1, orderBy: { priceMinor: "asc" } },
        media: { orderBy: { position: "asc" }, take: 1 },
      },
      orderBy: { publishedAt: "desc" },
      take: 6,
    }),
  ])

  return (
    <main>
      {/* Hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-5xl px-6 py-20 md:py-32 text-center">
          <h1 className="text-5xl md:text-7xl tracking-tight mb-6">
            Atelier
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            A curated marketplace where craftspeople sell their work
            and build a name as a maker.
          </p>
          <div className="mt-10 flex gap-4 justify-center">
            <Link
              href="/makers"
              className="border border-foreground px-6 py-3.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors"
            >
              Browse Makers
            </Link>
            <Link
              href="/apply"
              className="border border-border px-6 py-3.5 text-sm tracking-wider uppercase hover:bg-surface-raised transition-colors"
            >
              Apply to Sell
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Makers */}
      {featuredMakers.length > 0 && (
        <section className="border-b border-border">
          <div className="mx-auto max-w-5xl px-6 py-16 md:py-20">
            <h2 className="text-2xl md:text-3xl mb-2">Makers</h2>
            <p className="text-muted-foreground mb-8 max-w-lg">
              Meet the craftspeople recently admitted to Atelier — each chosen
              by our jury for exceptional work and a distinct point of view.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredMakers.map((maker) => (
                <Link
                  key={maker.id}
                  href={`/makers/${maker.slug}`}
                  className="group"
                >
                  <div className="aspect-[3/4] bg-surface-raised border border-border overflow-hidden mb-3">
                    {maker.portraitUrl ? (
                      <img
                        src={maker.portraitUrl}
                        alt={maker.slug}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
                        No portrait
                      </div>
                    )}
                  </div>
                  <h3 className="font-medium capitalize group-hover:text-accent transition-colors">
                    {maker.slug.replace(/-/g, " ")}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {maker.craftCategory?.replace(/_/g, " ")}
                    {maker.region && ` · ${maker.region}`}
                  </p>
                </Link>
              ))}
            </div>
            <div className="mt-8">
              <Link
                href="/makers"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                View all makers →
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Recent Works */}
      {recentWorks.length > 0 && (
        <section>
          <div className="mx-auto max-w-5xl px-6 py-16 md:py-20">
            <h2 className="text-2xl md:text-3xl mb-2">Recent Works</h2>
            <p className="text-muted-foreground mb-8 max-w-lg">
              New objects from the makers of Atelier — each with its own
              provenance, materials, and story.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentWorks.map((work) => (
                <Link
                  key={work.id}
                  href={`/works/${work.slug}`}
                  className="group"
                >
                  <div className="aspect-[4/5] bg-surface-raised border border-border overflow-hidden mb-3">
                    {work.media[0] ? (
                      <img
                        src={work.media[0].url}
                        alt={work.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
                        No image
                      </div>
                    )}
                  </div>
                  <h3 className="font-medium group-hover:text-accent transition-colors">
                    {work.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    by {work.maker.slug.replace(/-/g, " ")}
                    {work.variants[0] && ` · $${(work.variants[0].priceMinor / 100).toFixed(0)}`}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-6 py-12 text-sm text-muted-foreground">
          <p>Atelier — A curated marketplace for craftspeople</p>
        </div>
      </footer>
    </main>
  )
}
