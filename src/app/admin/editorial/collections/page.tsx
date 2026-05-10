import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CollectionsConsole } from "./collections-console"

export const dynamic = "force-dynamic"

export default async function AdminCollectionsPage() {
  const session = await auth()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    redirect("/sign-in")
  }

  const [collections, publishedWorks] = await Promise.all([
    prisma.editorialCollection.findMany({
      include: {
        _count: { select: { items: true } },
        items: {
          include: { work: { select: { title: true, slug: true } } },
          orderBy: { position: "asc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.work.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, title: true, slug: true, maker: { select: { slug: true } } },
      orderBy: { title: "asc" },
      take: 100,
    }),
  ])

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-3xl mb-8">Collections</h1>
        <CollectionsConsole collections={collections as any} availableWorks={publishedWorks as any} />
      </div>
    </main>
  )
}
