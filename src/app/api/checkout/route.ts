import { NextResponse } from "next/server"
import { getSession, guestDenied } from "@/lib/auth-utils"
import { prisma } from "@/lib/prisma"
import Stripe from "stripe"
import { logger } from "@/lib/logger"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-04-30.basil" as any,
})

export async function POST(req: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const denied = guestDenied(session)
  if (denied) return denied

  // Get user's cart
  const collector = await prisma.collector.findUnique({
    where: { userId: session.user.id },
    include: {
      cart: {
        include: {
          items: {
            include: {
              variant: {
                include: {
                  work: {
                    include: {
                      maker: { select: { id: true, slug: true, stripeAccountId: true, platformFeeBps: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  })

  if (!collector?.cart?.items.length) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 })
  }

  // Create the order first (PENDING status)
  const order = await prisma.order.create({
    data: {
      collectorId: collector.id,
      status: "PENDING",
      totalMinor: 0,
      currency: "USD",
      items: {
        create: collector.cart.items.map((item) => ({
          workVariantId: item.workVariantId,
          makerId: item.variant.work.makerId,
          priceMinor: item.variant.priceMinor * item.quantity,
          leadTimeDays: item.variant.work.leadTimeDays,
        })),
      },
    },
    include: { items: true },
  })

  // Calculate total
  const totalMinor = order.items.reduce((sum, item) => sum + item.priceMinor, 0)
  await prisma.order.update({
    where: { id: order.id },
    data: { totalMinor },
  })

  // Build Stripe line items with Connect transfers
  const lineItems = collector.cart.items.map((item) => ({
    price_data: {
      currency: "usd",
      product_data: {
        name: item.variant.work.title,
        metadata: { workVariantId: item.workVariantId, makerId: item.variant.work.makerId },
      },
      unit_amount: item.variant.priceMinor,
    },
    quantity: item.quantity,
  }))

  // Create Stripe Checkout session with Connect transfers
  const stripeSession = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: lineItems,
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/orders/${order.id}?success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/cart?cancelled=true`,
    metadata: { orderId: order.id },
    payment_intent_data: {
      application_fee_amount: Math.round(
        (totalMinor * (collector.cart.items[0]?.variant.work.maker.platformFeeBps || 1200)) / 10000
      ),
      ...(collector.cart.items[0]?.variant.work.maker.stripeAccountId
        ? { transfer_data: { destination: collector.cart.items[0].variant.work.maker.stripeAccountId } }
        : {}),
      metadata: { orderId: order.id },
    },
    // For multi-maker orders with Connect, we need separate transfers
    // This simplified version transfers to the first maker; full split uses transfers array
  })

  // Link Stripe session to order
  await prisma.order.update({
    where: { id: order.id },
    data: { stripeSessionId: stripeSession.id },
  })

  // Clear cart
  await prisma.cartItem.deleteMany({
    where: { cartId: collector.cart.id },
  })

  logger.info("Checkout session created", {
    orderId: order.id,
    stripeSessionId: stripeSession.id,
    totalMinor,
    itemCount: order.items.length,
  })

  return NextResponse.json({ url: stripeSession.url!, orderId: order.id })
}
