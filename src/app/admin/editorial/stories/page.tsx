import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { StoriesConsole } from "./stories-console"

export const dynamic = "force-dynamic"

export default async function AdminStoriesPage() {
  const session = await auth()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    redirect("/sign-in")
  }

  const [stories, makers] = await Promise.all([
    prisma.story.findMany({
      orderBy: { updatedAt: "desc" },
      include: { maker: { select: { slug: true } } },
    }),
    prisma.maker.findMany({
      where: { status: "LIVE" },
      select: { id: true, slug: true },
      orderBy: { slug: "asc" },
    }),
  ])

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-3xl mb-8">Stories</h1>
        <StoriesConsole stories={stories as any} makers={makers} />
      </div>
    </main>
  )
}
