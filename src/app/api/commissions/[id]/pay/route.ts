import { NextResponse } from "next/server"
import { getSession, guestDenied } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import Stripe from "stripe"
import { logger } from "@/lib/logger"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-04-30.basil" as any,
})

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const denied = guestDenied(session)
  if (denied) return denied

  const { id } = await params
  const body = await req.json()
  const { milestoneIndex } = body // Index of milestone in the milestones array

  const collector = await prisma.collector.findUnique({ where: { userId: session.user.id } })
  if (!collector) return NextResponse.json({ error: "Not a collector" }, { status: 403 })

  const commission = await prisma.commission.findUnique({
    where: { id },
    include: { maker: { select: { stripeAccountId: true } } },
  })

  if (!commission || commission.collectorId !== collector.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const milestones = commission.milestones as any[]
  if (!milestones || milestoneIndex === undefined || !milestones[milestoneIndex]) {
    return NextResponse.json({ error: "Invalid milestone" }, { status: 400 })
  }

  const milestone = milestones[milestoneIndex]
  if (milestone.status === "paid") {
    return NextResponse.json({ error: "Milestone already paid" }, { status: 400 })
  }

  const stripeSession = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [{
      price_data: {
        currency: "usd",
        product_data: {
          name: `Commission: ${milestone.description}`,
          description: `Milestone ${milestoneIndex + 1} of ${milestones.length}`,
        },
        unit_amount: milestone.amountMinor,
      },
      quantity: 1,
    }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/commissions/${id}?paid=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/commissions/${id}`,
    metadata: { commissionId: id, milestoneIndex: String(milestoneIndex) },
    payment_intent_data: {
      application_fee_amount: Math.round(milestone.amountMinor * 0.12),
      ...(commission.maker.stripeAccountId
        ? { transfer_data: { destination: commission.maker.stripeAccountId } }
        : {}),
    },
  })

  logger.info("Commission milestone payment initiated", {
    commissionId: id,
    milestoneIndex,
    amount: milestone.amountMinor,
  })

  return NextResponse.json({ url: stripeSession.url })
}
