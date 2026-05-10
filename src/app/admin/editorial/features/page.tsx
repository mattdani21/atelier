import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { FeaturesConsole } from "./features-console"

export const dynamic = "force-dynamic"

export default async function AdminFeaturesPage() {
  const session = await auth()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    redirect("/sign-in")
  }

  const [features, makers] = await Promise.all([
    prisma.feature.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.maker.findMany({
      where: { status: "LIVE" },
      select: { id: true, slug: true },
      orderBy: { slug: "asc" },
    }),
  ])

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-3xl mb-8">Features</h1>
        <FeaturesConsole features={features} makers={makers} />
      </div>
    </main>
  )
}
