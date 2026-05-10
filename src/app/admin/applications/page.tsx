import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { JuryQueue } from "./jury-queue"


export const dynamic = "force-dynamic"

export default async function AdminApplicationsPage() {
  const session = await auth()

  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "CURATOR")) {
    redirect("/sign-in")
  }

  const applications = await prisma.makerApplication.findMany({
    where: { status: { in: ["SUBMITTED", "IN_REVIEW"] } },
    include: {
      maker: {
        select: { id: true, slug: true, createdAt: true },
      },
    },
    orderBy: { createdAt: "asc" },
  })

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-3xl mb-2">Jury Queue</h1>
        <p className="text-muted-foreground mb-8">
          {applications.length} application{applications.length !== 1 ? "s" : ""} pending review
        </p>
        <JuryQueue applications={applications as any} />
      </div>
    </main>
  )
}
