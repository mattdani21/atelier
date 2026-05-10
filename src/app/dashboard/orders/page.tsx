import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { MakerOrdersClient } from "./maker-orders-client"

export const dynamic = "force-dynamic"

export default async function DashboardOrdersPage() {
  const session = await auth()
  const maker = await prisma.maker.findUnique({
    where: { userId: session!.user.id },
  })

  if (!maker) return null

  const orderItems = await prisma.orderItem.findMany({
    where: { makerId: maker.id },
    include: {
      order: {
        include: {
          collector: {
            include: { user: { select: { email: true } } },
          },
        },
      },
      variant: {
        include: {
          work: {
            include: {
              media: { orderBy: { position: "asc" }, take: 1 },
            },
          },
        },
      },
    },
    orderBy: { order: { createdAt: "desc" } },
  })

  return (
    <div>
      <h1 className="text-3xl mb-8">Orders</h1>
      <MakerOrdersClient items={orderItems as any} />
    </div>
  )
}
