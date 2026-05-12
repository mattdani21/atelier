import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import Stripe from "stripe"
import { logger, businessEvent } from "@/lib/logger"
import { sendEmail } from "@/lib/email"
import { OrderConfirmationEmail } from "@/emails/order-confirmation"
import { formatCurrency, formatLeadTime } from "@/lib/utils"
import { evaluateMakerTier } from "@/lib/tiers"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-04-30.basil" as any,
})

export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get("stripe-signature")!

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err: any) {
    logger.error("Stripe webhook signature verification failed", { error: err.message })
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 })
  }

  // P0.3: Webhook idempotency — prevent double-processing
  const existing = await prisma.processedWebhookEvent.findUnique({
    where: { id: event.id },
  })

  if (existing) {
    logger.info("Duplicate webhook event skipped", { eventId: event.id, type: event.type })
    return NextResponse.json({ received: true })
  }

  // Wrap idempotency marker + side effects in a single transaction.
  // If side effects fail, the marker is rolled back so Stripe retries can re-process.
  try {
    await prisma.$transaction(async (tx) => {
      // 1. Insert idempotency marker
      await tx.processedWebhookEvent.create({
        data: { id: event.id, type: event.type },
      })

      // 2. Process side effects
      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object as Stripe.Checkout.Session
          const orderId = session.metadata?.orderId

          if (orderId) {
            await tx.order.update({
              where: { id: orderId },
              data: { status: "CONFIRMED" },
            })
            businessEvent("order.confirmed", { orderId })
            logger.info("Order confirmed via Stripe webhook", { orderId })
          }
          break
        }

        case "checkout.session.expired": {
          const session = event.data.object as Stripe.Checkout.Session
          const orderId = session.metadata?.orderId

          if (orderId) {
            await tx.order.update({
              where: { id: orderId },
              data: { status: "CANCELLED" },
            })
            logger.info("Order cancelled (session expired)", { orderId })
          }
          break
        }

        case "account.updated": {
          const account = event.data.object as Stripe.Account
          if (account.metadata?.makerId && account.charges_enabled) {
            await tx.maker.update({
              where: { id: account.metadata.makerId },
              data: {
                stripeOnboarded: true,
                status: "LIVE",
              },
            })
            businessEvent("maker.stripe_onboarded", { makerId: account.metadata.makerId })
          }
          break
        }

        case "charge.refunded": {
          const charge = event.data.object as Stripe.Charge
          const orderId = charge.metadata?.orderId

          if (orderId) {
            await tx.order.update({
              where: { id: orderId },
              data: { status: "CANCELLED" },
            })
            businessEvent("order.refunded", {
              orderId,
              amountRefunded: charge.amount_refunded,
              stripeChargeId: charge.id,
            })
            logger.info("Order refunded via Stripe", {
              orderId,
              amountRefunded: charge.amount_refunded,
            })
          }
          break
        }
      }
    })

    // ── Post-transaction side effects (safe to retry or lose) ──
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session
      const orderId = session.metadata?.orderId

      if (orderId) {
        const order = await prisma.order.findUnique({
          where: { id: orderId },
          include: {
            collector: { include: { user: { select: { email: true } } } },
            items: {
              include: {
                variant: {
                  include: {
                    work: {
                      include: { maker: { select: { slug: true } } },
                    },
                  },
                },
              },
            },
          },
        })

        if (order) {
          const emailItems = order.items.map((item) => ({
            title: item.variant?.work.title || "Work",
            makerName: (item.variant?.work.maker?.slug || "maker").replace(/-/g, " "),
            price: formatCurrency(item.priceMinor),
            leadTime: formatLeadTime(item.leadTimeDays),
          }))

          sendEmail({
            to: order.collector.user.email,
            subject: `Order confirmed — ${order.id.slice(-8).toUpperCase()}`,
            react: OrderConfirmationEmail({
              orderId: order.id,
              orderUrl: `${process.env.NEXT_PUBLIC_APP_URL}/orders/${order.id}`,
              items: emailItems,
              total: formatCurrency(order.totalMinor),
            }),
          }).catch(() => {})

          // Evaluate maker tiers after order confirmation
          const makerIds = order.items.map((i) => i.makerId)
          for (const mid of [...new Set(makerIds)]) {
            evaluateMakerTier(mid).catch(() => {})
          }
        }
      }
    }
  } catch (err: any) {
    logger.error("Stripe webhook handler error", { error: err.message, eventType: event.type })
    return NextResponse.json({ error: "Handler error" }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
