import { prisma } from "@/lib/prisma"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function Home() {
  const [featuredMakers, recentWorks, currentFeature, currentCollection, recentStories] =
    await Promise.all([
      prisma.maker.findMany({
        where: { status: "LIVE" },
        include: { _count: { select: { works: true } } },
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
      prisma.feature.findFirst({
        where: { publishedAt: { not: null } },
        orderBy: { publishedAt: "desc" },
      }),
      prisma.editorialCollection.findFirst({
        where: { publishedAt: { not: null } },
        include: {
          items: {
            orderBy: { position: "asc" },
            take: 6,
            include: {
              work: {
                include: {
                  maker: { select: { slug: true } },
                  variants: { take: 1, orderBy: { priceMinor: "asc" } },
                  media: { orderBy: { position: "asc" }, take: 1 },
                },
              },
            },
          },
        },
        orderBy: { publishedAt: "desc" },
      }),
      prisma.story.findMany({
        where: { publishedAt: { not: null } },
        orderBy: { publishedAt: "desc" },
        take: 2,
        include: { maker: { select: { slug: true, portraitUrl: true } } },
      }),
    ])

  // Resolve feature target (maker for maker-of-the-month)
  let featuredMaker = null
  if (currentFeature?.kind === "MAKER_OF_THE_MONTH" && currentFeature.targetId) {
    featuredMaker = await prisma.maker.findUnique({
      where: { id: currentFeature.targetId },
      include: {
        works: {
          where: { status: "PUBLISHED" },
          include: {
            variants: { take: 1, orderBy: { priceMinor: "asc" } },
            media: { orderBy: { position: "asc" }, take: 1 },
          },
          orderBy: { publishedAt: "desc" },
          take: 3,
        },
      },
    })
  }

  return (
    <main>
      {/* Hero — editorial */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-5xl px-6 py-20 md:py-32">
          {currentFeature ? (
            <div className="text-center md:text-left">
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">
                {currentFeature.kind === "MAKER_OF_THE_MONTH" ? "Maker of the Month" :
                 currentFeature.kind === "DISPATCH" ? "Dispatch" : "Editorial"}
              </p>
              <h1 className="text-5xl md:text-7xl tracking-tight mb-6">Atelier</h1>
              <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl leading-relaxed">
                A curated marketplace where craftspeople sell their work
                and build a name as a maker.
              </p>
              {featuredMaker && (
                <div className="mt-8">
                  <Link href={`/makers/${featuredMaker.slug}`}
                    className="inline-flex items-center gap-4 group">
                    {featuredMaker.portraitUrl && (
                      <div className="w-16 h-16 bg-surface-raised border border-border overflow-hidden">
                        <img src={featuredMaker.portraitUrl} alt={featuredMaker.slug}
                          className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div>
                      <span className="text-sm text-muted-foreground">Featured maker</span>
                      <p className="text-xl capitalize group-hover:text-accent transition-colors">
                        {featuredMaker.slug.replace(/-/g, " ")}
                      </p>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center">
              <h1 className="text-5xl md:text-7xl tracking-tight mb-6">Atelier</h1>
              <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                A curated marketplace where craftspeople sell their work
                and build a name as a maker.
              </p>
            </div>
          )}
          <div className="mt-10 flex gap-4 justify-center md:justify-start">
            <Link href="/makers"
              className="border border-foreground px-6 py-3.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors">
              Browse Makers
            </Link>
            <Link href="/apply"
              className="border border-border px-6 py-3.5 text-sm tracking-wider uppercase hover:bg-surface-raised transition-colors">
              Apply to Sell
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Maker of the Month works */}
      {featuredMaker && featuredMaker.works.length > 0 && (
        <section className="border-b border-border">
          <div className="mx-auto max-w-5xl px-6 py-16 md:py-20">
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Maker of the Month</p>
            <h2 className="text-2xl md:text-3xl mb-2 capitalize">{featuredMaker.slug.replace(/-/g, " ")}</h2>
            <p className="text-muted-foreground mb-8 max-w-lg">
              {featuredMaker.bio || "Featured for exceptional craft and a distinct point of view."}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredMaker.works.map((work: any) => (
                <Link key={work.id} href={`/works/${work.slug}`} className="group">
                  <div className="aspect-[4/5] bg-surface-raised border border-border overflow-hidden mb-3">
                    {work.media[0] ? (
                      <img src={work.media[0].url} alt={work.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">No image</div>
                    )}
                  </div>
                  <h3 className="font-medium group-hover:text-accent transition-colors">{work.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {work.variants[0] && `$${(work.variants[0].priceMinor / 100).toFixed(0)}`}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Curated Collection */}
      {currentCollection && currentCollection.items.length > 0 && (
        <section className="border-b border-border">
          <div className="mx-auto max-w-5xl px-6 py-16 md:py-20">
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Curated Collection</p>
            <h2 className="text-2xl md:text-3xl mb-2">{currentCollection.title}</h2>
            {currentCollection.copy && (
              <p className="text-muted-foreground mb-8 max-w-lg">{currentCollection.copy}</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {currentCollection.items.map((item: any) => (
                <Link key={item.id} href={`/works/${item.work.slug}`} className="group">
                  <div className="aspect-[4/5] bg-surface-raised border border-border overflow-hidden mb-3">
                    {item.work.media[0] ? (
                      <img src={item.work.media[0].url} alt={item.work.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">No image</div>
                    )}
                  </div>
                  <h3 className="font-medium group-hover:text-accent transition-colors">{item.work.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    by {item.work.maker.slug.replace(/-/g, " ")}
                    {item.work.variants[0] && ` · $${(item.work.variants[0].priceMinor / 100).toFixed(0)}`}
                  </p>
                </Link>
              ))}
            </div>
            <div className="mt-8">
              <Link href={`/collections/${currentCollection.slug}`}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                View full collection →
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Recent Stories */}
      {recentStories.length > 0 && (
        <section className="border-b border-border">
          <div className="mx-auto max-w-5xl px-6 py-16 md:py-20">
            <h2 className="text-2xl md:text-3xl mb-2">Stories</h2>
            <p className="text-muted-foreground mb-8 max-w-lg">
              Long-form writing on the makers, techniques, and regions of Atelier.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {recentStories.map((story) => (
                <Link key={story.id} href={`/stories/${story.slug}`}
                  className="border border-border p-6 hover:border-foreground transition-colors group">
                  <h3 className="text-xl font-medium group-hover:text-accent transition-colors mb-2">{story.title}</h3>
                  {story.maker && (
                    <p className="text-sm text-muted-foreground mb-3 capitalize">
                      About {story.maker.slug.replace(/-/g, " ")}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {story.bodyMarkdown.slice(0, 200).replace(/[#*_]/g, "")}...
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Makers directory */}
      {featuredMakers.length > 0 && (
        <section className="border-b border-border">
          <div className="mx-auto max-w-5xl px-6 py-16 md:py-20">
            <h2 className="text-2xl md:text-3xl mb-2">Makers</h2>
            <p className="text-muted-foreground mb-8 max-w-lg">
              Meet the craftspeople recently admitted to Atelier.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredMakers.map((maker) => (
                <Link key={maker.id} href={`/makers/${maker.slug}`} className="group">
                  <div className="aspect-[3/4] bg-surface-raised border border-border overflow-hidden mb-3">
                    {maker.portraitUrl ? (
                      <img src={maker.portraitUrl} alt={maker.slug}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">No portrait</div>
                    )}
                  </div>
                  <h3 className="font-medium capitalize group-hover:text-accent transition-colors">{maker.slug.replace(/-/g, " ")}</h3>
                  <p className="text-sm text-muted-foreground">
                    {maker.craftCategory?.replace(/_/g, " ")}
                    {maker.region && ` · ${maker.region}`}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recent Works — fallback if no featured/collection content */}
      {!currentCollection && !featuredMaker && recentWorks.length > 0 && (
        <section>
          <div className="mx-auto max-w-5xl px-6 py-16 md:py-20">
            <h2 className="text-2xl md:text-3xl mb-2">Recent Works</h2>
            <p className="text-muted-foreground mb-8 max-w-lg">New objects from the makers of Atelier.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentWorks.map((work) => (
                <Link key={work.id} href={`/works/${work.slug}`} className="group">
                  <div className="aspect-[4/5] bg-surface-raised border border-border overflow-hidden mb-3">
                    {work.media[0] ? (
                      <img src={work.media[0].url} alt={work.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">No image</div>
                    )}
                  </div>
                  <h3 className="font-medium group-hover:text-accent transition-colors">{work.title}</h3>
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

      <footer className="border-t border-border">
        <div className="mx-auto max-w-5xl px-6 py-12 text-sm text-muted-foreground">
          <p>Atelier — A curated marketplace for craftspeople</p>
        </div>
      </footer>
    </main>
  )
}
