import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import Link from "next/link"


export const dynamic = "force-dynamic"

export default async function DashboardWorksPage() {
  const session = await auth()
  const maker = await prisma.maker.findUnique({
    where: { userId: session!.user.id },
    include: {
      works: {
        include: {
          variants: { take: 1 },
          media: { orderBy: { position: "asc" }, take: 1 },
        },
        orderBy: { updatedAt: "desc" },
      },
    },
  })

  if (!maker) return null

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl">Works</h1>
        <Link
          href="/dashboard/works/new"
          className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors"
        >
          New Work
        </Link>
      </div>

      {maker.works.length === 0 ? (
        <div className="border border-border p-12 text-center">
          <p className="text-muted-foreground mb-4">You haven&apos;t added any works yet.</p>
          <Link
            href="/dashboard/works/new"
            className="border border-foreground px-5 py-2.5 text-sm tracking-wider uppercase hover:bg-foreground hover:text-background transition-colors inline-block"
          >
            Add your first work
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {maker.works.map((work) => (
            <Link
              key={work.id}
              href={`/dashboard/works/${work.slug}`}
              className="border border-border hover:border-foreground transition-colors group"
            >
              {work.media[0] ? (
                <div className="aspect-[4/3] bg-surface-raised overflow-hidden">
                  <img
                    src={work.media[0].url}
                    alt={work.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
              ) : (
                <div className="aspect-[4/3] bg-surface-raised flex items-center justify-center">
                  <span className="text-muted-foreground text-sm">No image</span>
                </div>
              )}
              <div className="p-4">
                <p className="font-medium group-hover:text-accent transition-colors">{work.title}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className={`text-xs uppercase ${work.status === "PUBLISHED" ? "text-foreground" : "text-muted-foreground"}`}>
                    {work.status}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {work.editionKind.replace(/_/g, " ")}
                  </span>
                  {work.variants[0] && (
                    <span className="text-xs text-muted-foreground">
                      ${(work.variants[0].priceMinor / 100).toFixed(0)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
