import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CommissionForm } from "./commission-form"

export const dynamic = "force-dynamic"

export default async function NewCommissionPage({
  searchParams,
}: {
  searchParams: Promise<{ makerId?: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/sign-in")

  const { makerId } = await searchParams

  const maker = makerId
    ? await prisma.maker.findUnique({ where: { id: makerId }, select: { id: true, slug: true, acceptsCommissions: true } })
    : null

  if (maker && !maker.acceptsCommissions) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl mb-2">This maker does not accept commissions</h1>
          <a href={`/makers/${maker.slug}`} className="text-sm text-muted-foreground hover:text-foreground">View profile</a>
        </div>
      </main>
    )
  }

  // Get all makers who accept commissions
  const makers = makerId ? null : await prisma.maker.findMany({
    where: { status: "LIVE", acceptsCommissions: true },
    select: { id: true, slug: true, craftCategory: true },
    orderBy: { slug: "asc" },
  })

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <h1 className="text-4xl mb-4">Request a Commission</h1>
        <p className="text-muted-foreground mb-10 max-w-lg leading-relaxed">
          Describe what you&apos;d like made. The maker will review your brief
          and propose terms including price, timeline, and milestones.
        </p>
        <CommissionForm selectedMaker={maker} makers={makers} />
      </div>
    </main>
  )
}
