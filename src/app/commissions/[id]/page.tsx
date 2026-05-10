import { auth } from "@/lib/auth"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CommissionDetail } from "./commission-detail"

export const dynamic = "force-dynamic"

export default async function CommissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user) notFound()

  const { id } = await params
  const commission = await prisma.commission.findUnique({
    where: { id },
    include: {
      maker: { select: { id: true, slug: true, stripeAccountId: true } },
      collector: { select: { id: true, publicHandle: true, userId: true } },
    },
  })

  if (!commission) notFound()

  // Determine role
  const maker = await prisma.maker.findUnique({ where: { userId: session.user.id } })
  const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })

  const isMaker = maker?.id === commission.makerId
  const isCollector = collector?.id === commission.collectorId

  if (!isMaker && !isCollector) notFound()

  // Get conversation
  const conversation = await prisma.conversation.findFirst({
    where: { scopeKind: "COMMISSION", scopeId: id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  })

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <CommissionDetail
          commission={commission as any}
          isMaker={isMaker}
          conversation={conversation as any}
          userId={session.user.id}
        />
      </div>
    </main>
  )
}
