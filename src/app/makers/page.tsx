import { prisma } from "@/lib/prisma"
import Link from "next/link"


export const dynamic = "force-dynamic"

export default async function MakersDirectoryPage() {
  const makers = await prisma.maker.findMany({
    where: { status: "LIVE" },
    include: {
      _count: { select: { works: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-4xl md:text-5xl mb-4">Makers</h1>
        <p className="text-lg text-muted-foreground mb-12 max-w-lg">
          Meet the craftspeople of Atelier — each admitted by our jury for
          exceptional skill and a distinct point of view.
        </p>

        {makers.length === 0 ? (
          <div className="border border-border p-12 text-center">
            <p className="text-muted-foreground">The first makers are being onboarded. Check back soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {makers.map((maker) => (
              <Link
                key={maker.id}
                href={`/makers/${maker.slug}`}
                className="border border-border hover:border-foreground transition-colors group"
              >
                {maker.portraitUrl ? (
                  <div className="aspect-[4/3] bg-surface-raised overflow-hidden">
                    <img
                      src={maker.portraitUrl}
                      alt={maker.slug}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                  </div>
                ) : (
                  <div className="aspect-[4/3] bg-surface-raised flex items-center justify-center text-muted-foreground text-sm">
                    No portrait
                  </div>
                )}
                <div className="p-5">
                  <h2 className="text-xl font-medium capitalize group-hover:text-accent transition-colors">
                    {maker.slug.replace(/-/g, " ")}
                  </h2>
                  <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                    {maker.craftCategory && (
                      <span className="capitalize">{maker.craftCategory.replace(/_/g, " ")}</span>
                    )}
                    <span>·</span>
                    <span>{maker._count.works} work{maker._count.works !== 1 ? "s" : ""}</span>
                  </div>
                  {maker.region && (
                    <p className="text-xs text-muted-foreground mt-1">{maker.region}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
