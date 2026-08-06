import { NextResponse } from "next/server"
import { getSession, guestDenied } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"

export async function GET() {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const collector = session.user.id
    ? await prisma.collector.findUnique({ where: { userId: session.user.id } })
    : null

  if (!collector) return NextResponse.json({ orders: [] })

  const orders = await prisma.order.findMany({
    where: { collectorId: collector.id },
    include: {
      items: {
        include: {
          variant: {
            include: {
              work: {
                include: {
                  media: { orderBy: { position: "asc" }, take: 1 },
                  maker: { select: { slug: true } },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json({ orders })
}
