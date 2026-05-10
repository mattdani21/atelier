import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"

export const dynamic = "force-dynamic"

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const collection = await prisma.editorialCollection.findUnique({ where: { slug }, select: { title: true, copy: true } })
  return {
    title: collection?.title || "Collection",
    description: collection?.copy?.slice(0, 160),
  }
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params
  const collection = await prisma.editorialCollection.findUnique({
    where: { slug },
    include: {
      items: {
        orderBy: { position: "asc" },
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
  })

  if (!collection?.publishedAt) notFound()

  return (
    <main className="min-h-screen">
      {/* Hero */}
      <header className="border-b border-border">
        <div className="mx-auto max-w-5xl px-6 py-16 md:py-24">
          {collection.heroMediaUrl && (
            <div className="aspect-[21/9] bg-surface-raised border border-border overflow-hidden mb-10">
              <img src={collection.heroMediaUrl} alt={collection.title}
                className="w-full h-full object-cover" />
            </div>
          )}
          <h1 className="text-4xl md:text-5xl mb-4">{collection.title}</h1>
          {collection.copy && (
            <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl">{collection.copy}</p>
          )}
          <p className="text-sm text-muted-foreground mt-4">
            {collection.items.length} work{collection.items.length !== 1 ? "s" : ""}
          </p>
        </div>
      </header>

      {/* Works grid */}
      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {collection.items.map((item) => (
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
              {item.caption && <p className="text-xs text-muted-foreground mt-1">{item.caption}</p>}
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
