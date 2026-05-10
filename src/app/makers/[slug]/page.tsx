import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"

export const dynamic = "force-dynamic"

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const maker = await prisma.maker.findUnique({
    where: { slug },
    select: { bio: true },
  })

  return {
    title: slug,
    description: maker?.bio?.slice(0, 160) || `The atelier of ${slug}`,
  }
}

export default async function MakerProfilePage({ params }: Props) {
  const { slug } = await params

  const maker = await prisma.maker.findUnique({
    where: { slug },
    include: {
      verifications: { where: { verifiedAt: { not: null } } },
      works: {
        where: { status: "PUBLISHED" },
        include: {
          variants: { take: 1 },
          media: { orderBy: { position: "asc" }, take: 1 },
        },
        orderBy: { publishedAt: "desc" },
      },
      _count: { select: { works: true, followers: true } },
      testimonials: {
        where: { moderated: true, displayed: true },
        include: { collector: { select: { publicHandle: true } } },
        orderBy: { createdAt: "desc" },
        take: 3,
      },
    },
  })

  if (!maker || maker.status !== "LIVE") notFound()

  return (
    <main className="min-h-screen">
      {/* Hero */}
      <header className="border-b border-border">
        <div className="mx-auto max-w-5xl px-6 py-16 md:py-24">
          <div className="flex flex-col md:flex-row gap-10 items-start">
            {maker.portraitUrl && (
              <div className="w-32 h-32 md:w-40 md:h-40 bg-surface-raised border border-border overflow-hidden flex-shrink-0">
                <img
                  src={maker.portraitUrl}
                  alt={maker.slug}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <h1 className="text-4xl md:text-5xl">{maker.slug.replace(/-/g, " ")}</h1>
                <span className="text-xs uppercase tracking-widest border border-border px-2 py-1">
                  {maker.tier}
                </span>
              </div>

              {maker.bio && (
                <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mt-2">
                  {maker.bio}
                </p>
              )}

              <div className="flex flex-wrap gap-4 mt-6 text-sm text-muted-foreground">
                {maker.region && <span>{maker.region}</span>}
                {maker.craftCategory && (
                  <span className="capitalize">{maker.craftCategory.replace(/_/g, " ")}</span>
                )}
                <span>{maker._count.works} work{maker._count.works !== 1 ? "s" : ""}</span>
                {maker._count.followers > 0 && (
                  <span>{maker._count.followers} collector{maker._count.followers !== 1 ? "s" : ""}</span>
                )}
              </div>

              {maker.acceptsCommissions && (
                <div className="mt-4">
                  <a
                    href={`/commissions/new?makerId=${maker.id}`}
                    className="inline-block border border-border px-5 py-2.5 text-sm tracking-wider uppercase hover:border-foreground hover:bg-surface-raised transition-colors"
                  >
                    Request a Commission
                  </a>
                </div>
              )}

              {/* Verifications */}
              {maker.verifications.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {maker.verifications.map((v) => (
                    <span
                      key={v.id}
                      className="text-xs border border-border px-2 py-1"
                      title={`${v.kind.replace(/_/g, " ").toLowerCase()} verified`}
                    >
                      ✓ {v.kind.replace(/_/g, " ").toLowerCase()}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Story */}
      {maker.story && (
        <section className="border-b border-border">
          <div className="mx-auto max-w-3xl px-6 py-16">
            <h2 className="text-2xl mb-6">Story</h2>
            <div className="prose prose-lg leading-relaxed whitespace-pre-wrap text-muted-foreground">
              {maker.story}
            </div>
          </div>
        </section>
      )}

      {/* Workshop photos */}
      {maker.workshopPhotos?.length > 0 && (
        <section className="border-b border-border">
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 className="text-2xl mb-6">Workshop</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {maker.workshopPhotos.map((url, i) => (
                <div key={i} className="aspect-[4/3] bg-surface-raised border border-border overflow-hidden">
                  <img
                    src={url}
                    alt={`Workshop photo ${i + 1}`}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Works */}
      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-2xl mb-8">Works</h2>

        {maker.works.length === 0 ? (
          <p className="text-muted-foreground">No works available yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {maker.works.map((work) => (
              <Link
                key={work.id}
                href={`/works/${work.slug}`}
                className="group"
              >
                <div className="aspect-[4/5] bg-surface-raised border border-border overflow-hidden mb-4">
                  {work.media[0] ? (
                    <img
                      src={work.media[0].url}
                      alt={work.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      No image
                    </div>
                  )}
                </div>
                <h3 className="font-medium group-hover:text-accent transition-colors">
                  {work.title}
                </h3>
                <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                  <span>{work.editionKind.replace(/_/g, " ")}</span>
                  {work.variants[0] && (
                    <span>${(work.variants[0].priceMinor / 100).toFixed(0)}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Testimonials */}
      {maker.testimonials?.length > 0 && (
        <section className="border-t border-border">
          <div className="mx-auto max-w-3xl px-6 py-16">
            <h2 className="text-2xl mb-6">From Collectors</h2>
            <div className="space-y-6">
              {maker.testimonials.map((t: any) => (
                <div key={t.id} className="border-l-2 border-border pl-6">
                  <p className="text-muted-foreground leading-relaxed italic">
                    &ldquo;{t.body}&rdquo;
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    — {t.collector.publicHandle || "A collector"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Navigation back */}
      <div className="mx-auto max-w-5xl px-6 pb-16">
        <Link href="/makers" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          ← All makers
        </Link>
      </div>
    </main>
  )
}
