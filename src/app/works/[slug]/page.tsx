import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"
import { formatCurrency, formatLeadTime } from "@/lib/utils"

export const dynamic = "force-dynamic"

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const work = await prisma.work.findFirst({
    where: { slug },
    select: { title: true, description: true },
  })

  return {
    title: work?.title || "Work",
    description: work?.description?.slice(0, 160),
  }
}

export default async function WorkPage({ params }: Props) {
  const { slug } = await params

  const work = await prisma.work.findFirst({
    where: { slug },
    include: {
      maker: {
        select: {
          id: true,
          slug: true,
          region: true,
          craftCategory: true,
          tier: true,
          portraitUrl: true,
        },
      },
      variants: true,
      materials: true,
      media: { orderBy: { position: "asc" } },
      processNotes: { take: 1 },
    },
  })

  if (!work || work.status !== "PUBLISHED") notFound()

  const primaryVariant = work.variants[0]
  const processNote = work.processNotes[0]

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-6xl px-6 py-10 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16">
          {/* Image gallery */}
          <div className="space-y-4">
            {work.media.length > 0 ? (
              <>
                <div className="aspect-[4/5] bg-surface-raised border border-border overflow-hidden">
                  <img
                    src={work.media[0].url}
                    alt={work.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {work.media.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {work.media.slice(1).map((m) => (
                      <div key={m.id} className="aspect-square bg-surface-raised border border-border overflow-hidden">
                        <img
                          src={m.url}
                          alt={m.altText || work.title}
                          className="w-full h-full object-cover hover:opacity-80 transition-opacity cursor-pointer"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="aspect-[4/5] bg-surface-raised border border-border flex items-center justify-center text-muted-foreground">
                No image
              </div>
            )}
          </div>

          {/* Details */}
          <div>
            {/* Maker link — more prominent than title per spec §5.3 */}
            <Link
              href={`/makers/${work.maker.slug}`}
              className="inline-flex items-center gap-3 mb-4 group"
            >
              {work.maker.portraitUrl && (
                <div className="w-10 h-10 bg-surface-raised border border-border overflow-hidden">
                  <img
                    src={work.maker.portraitUrl}
                    alt={work.maker.slug}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div>
                <span className="text-sm text-muted-foreground">By</span>{" "}
                <span className="text-sm font-medium group-hover:text-accent transition-colors">
                  {work.maker.slug.replace(/-/g, " ")}
                </span>
              </div>
            </Link>

            <h1 className="text-3xl md:text-4xl mb-4">{work.title}</h1>

            {work.description && (
              <p className="text-muted-foreground leading-relaxed mb-8">
                {work.description}
              </p>
            )}

            {/* Price + lead time */}
            <div className="border border-border p-6 mb-8">
              {primaryVariant ? (
                <div className="text-2xl mb-2">
                  {formatCurrency(primaryVariant.priceMinor)}
                </div>
              ) : (
                <div className="text-lg text-muted-foreground mb-2">Price on request</div>
              )}
              <div className="text-sm text-muted-foreground">
                {work.editionKind === "MADE_TO_ORDER"
                  ? `Made to order — ${formatLeadTime(work.leadTimeDays)}`
                  : work.editionKind === "ONE_OF_ONE"
                    ? "One of one"
                    : work.editionKind === "LIMITED"
                      ? `Edition of ${work.editionSize}`
                      : "Open edition"}
              </div>

              <button className="w-full mt-4 border border-foreground px-6 py-3 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors">
                Add to cart
              </button>
            </div>

            {/* Provenance block */}
            <div className="space-y-6">
              {/* Materials */}
              {work.materials.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-3">
                    Materials
                  </h3>
                  <ul className="space-y-2">
                    {work.materials.map((m) => (
                      <li key={m.id} className="text-sm flex justify-between">
                        <span>{m.name}</span>
                        {m.origin && (
                          <span className="text-muted-foreground">{m.origin}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Process */}
              {processNote && (
                <div>
                  <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-3">
                    Process
                  </h3>
                  {processNote.hours && (
                    <p className="text-sm">{processNote.hours} hours of work</p>
                  )}
                  {processNote.technique && (
                    <p className="text-sm text-muted-foreground mt-1">{processNote.technique}</p>
                  )}
                  {processNote.notes && (
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed whitespace-pre-wrap">
                      {processNote.notes}
                    </p>
                  )}
                </div>
              )}

              {/* Edition info */}
              <div>
                <h3 className="text-sm font-medium uppercase tracking-wider text-muted-foreground mb-3">
                  Edition
                </h3>
                <p className="text-sm">
                  {work.editionKind.replace(/_/g, " ").toLowerCase()}
                  {work.editionSize ? ` of ${work.editionSize}` : ""}
                </p>
              </div>
            </div>

            {/* Related maker */}
            <div className="mt-10 pt-8 border-t border-border">
              <Link
                href={`/makers/${work.maker.slug}`}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                View all works by {work.maker.slug.replace(/-/g, " ")} →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
