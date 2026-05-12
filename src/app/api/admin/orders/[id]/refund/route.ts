import { NextResponse } from "next/server"
import { getSession } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import { processRefund, getRefundEligibility } from "@/lib/refunds"
import { logger } from "@/lib/logger"
import { sendEmail } from "@/lib/email"
import { RefundIssuedEmail } from "@/emails/refund-issued"
import { z } from "zod"

const refundSchema = z.object({
  amountMinor: z.number().int().min(0).default(0),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  refundItemIds: z.array(z.string()).optional(),
})

/**
 * GET — check refund eligibility and policy for an order
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 })

  const { id } = await params
  const eligibility = await getRefundEligibility(id)
  return NextResponse.json(eligibility)
}

/**
 * POST — issue a refund
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Admin only" }, { status: 403 })

  const { id: orderId } = await params
  const body = await req.json()
  const parsed = refundSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
  }

  const result = await processRefund({
    orderId,
    amountMinor: parsed.data.amountMinor,
    reason: parsed.data.reason,
    source: "admin",
    actorId: session.user.id,
    refundItemIds: parsed.data.refundItemIds,
  })

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  // Notify both parties
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      collector: { include: { user: { select: { email: true, name: true } } } },
      items: {
        include: {
          maker: { include: { user: { select: { email: true, name: true } } } },
        },
      },
    },
  })

  if (order) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

    // Notify collector
    if (order.collector.user.email) {
      sendEmail({
        to: order.collector.user.email,
        subject: `Refund processed — Order ${orderId.slice(-8).toUpperCase()}`,
        react: RefundIssuedEmail({
          collectorName: order.collector.user.name || "Collector",
          orderId,
          orderUrl: `${appUrl}/orders/${orderId}`,
          refundAmount: `$${(result.refundedAmountMinor / 100).toFixed(2)}`,
          reason: parsed.data.reason,
          isPartial: result.refundedAmountMinor < order.totalMinor,
        }),
      }).catch(() => {})
    }

    // Notify makers
    const makerIds = new Set(order.items.map((i) => i.makerId))
    for (const mid of Array.from(makerIds)) {
      const item = order.items.find((i) => i.makerId === mid)
      if (item?.maker.user.email) {
        sendEmail({
          to: item.maker.user.email,
          subject: `Refund issued — Order ${orderId.slice(-8).toUpperCase()}`,
          react: RefundIssuedEmail({
            collectorName: item.maker.user.name || "Maker",
            orderId,
            orderUrl: `${appUrl}/dashboard/orders`,
            refundAmount: `$${(result.refundedAmountMinor / 100).toFixed(2)}`,
            reason: parsed.data.reason,
            isPartial: result.refundedAmountMinor < order.totalMinor,
          }),
        }).catch(() => {})
      }
    }

    logger.info("Refund notifications sent", { orderId })
  }

  return NextResponse.json(result)
}
