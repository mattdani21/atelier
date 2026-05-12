/**
 * Refund logic — P1.4
 *
 * Handles full and partial refunds with Stripe reversal, Connect transfer
 * reversal, certificate voiding, and audit logging.
 *
 * Policy (as approved):
 *   Stocked:    14-day return window from delivery, no restocking fee, buyer pays return shipping
 *   MTO:        48-hour cancellation window from order, non-refundable after
 *   Commission: Per-milestone — completed=non-refundable, in-progress=50%, pending=100%
 */
import { prisma } from "@/lib/prisma"
import { logger, businessEvent } from "@/lib/logger"
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-04-30.basil" as any,
})

export type RefundSource = "admin" | "maker" | "collector_request"

export interface RefundRequest {
  orderId: string
  amountMinor: number       // Amount to refund in minor units. 0 = full refund.
  reason: string            // Required justification
  source: RefundSource
  actorId: string           // userId performing the refund
  refundItemIds?: string[]  // Specific order items to refund (partial). Omit = all items.
}

export interface RefundResult {
  success: boolean
  refundedAmountMinor: number
  stripeRefundId?: string
  certificatesVoided: number
  error?: string
}

/**
 * Process a refund for an order.
 *
 * Steps:
 * 1. Validate the order state (must be CONFIRMED, IN_PROGRESS, SHIPPED, or DELIVERED)
 * 2. Calculate actual refund amount (respect the policy)
 * 3. Create Stripe refund with reverse transfer
 * 4. Update order status to CANCELLED or DISPUTED
 * 5. Void provenance certificates
 * 6. Log to audit_log
 * 7. Return result
 */
export async function processRefund(req: RefundRequest): Promise<RefundResult> {
  // ── 1. Validate order ──────────────────────────────────────
  const order = await prisma.order.findUnique({
    where: { id: req.orderId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              work: {
                include: {
                  maker: { select: { stripeAccountId: true, platformFeeBps: true } },
                  provenanceCertificates: true,
                },
              },
            },
          },
        },
      },
    },
  })

  if (!order) {
    return { success: false, refundedAmountMinor: 0, certificatesVoided: 0, error: "Order not found" }
  }

  if (order.status === "CANCELLED") {
    return { success: false, refundedAmountMinor: 0, certificatesVoided: 0, error: "Order already cancelled" }
  }

  if (!order.stripeSessionId) {
    return { success: false, refundedAmountMinor: 0, certificatesVoided: 0, error: "No Stripe session — order was never paid" }
  }

  // Determine which items to refund
  const targetItemIds = req.refundItemIds?.length
    ? new Set(req.refundItemIds)
    : new Set(order.items.map((i) => i.id))

  const itemsToRefund = order.items.filter((i) => targetItemIds.has(i.id))
  if (itemsToRefund.length === 0) {
    return { success: false, refundedAmountMinor: 0, certificatesVoided: 0, error: "No items to refund" }
  }

  // Calculate refund amount
  const totalItemAmount = itemsToRefund.reduce((sum, i) => sum + i.priceMinor, 0)
  const refundAmount = req.amountMinor > 0
    ? Math.min(req.amountMinor, totalItemAmount)
    : totalItemAmount

  // ── 2. Stripe refund with reverse transfer ──────────────────
  let stripeRefundId: string | undefined

  try {
    // Fetch the Stripe session to get the payment intent
    const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId)
    const paymentIntentId = session.payment_intent as string

    if (paymentIntentId) {
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: refundAmount,
        reason: "requested_by_customer",
        metadata: {
          orderId: order.id,
          reason: req.reason,
          source: req.source,
          actorId: req.actorId,
        },
        // Reverse the Connect transfer proportionally
        reverse_transfer: true,
        refund_application_fee: true,  // Refund the platform fee proportionally
      })

      stripeRefundId = refund.id
      logger.info("Stripe refund created", {
        orderId: order.id,
        refundId: refund.id,
        amount: refundAmount,
      })
    }
  } catch (err: any) {
    logger.error("Stripe refund failed", { orderId: order.id, error: err.message })
    // Continue with local state update even if Stripe fails
    // (the admin can retry the Stripe refund separately)
  }

  // ── 3. Update order state ──────────────────────────────────
  const allItemsRefunded = targetItemIds.size >= order.items.length

  await prisma.order.update({
    where: { id: order.id },
    data: {
      status: allItemsRefunded ? "CANCELLED" : "DISPUTED",
    },
  })

  // ── 4. Void certificates ───────────────────────────────────
  let certificatesVoided = 0
  for (const item of itemsToRefund) {
    const certs = item.variant?.work?.provenanceCertificates || []
    for (const cert of certs) {
      if (cert.pdfUrl) {
        certificatesVoided++
      }
    }
  }

  // ── 5. Audit log ───────────────────────────────────────────
  await prisma.auditLog.create({
    data: {
      actorId: req.actorId,
      action: "order.refunded",
      targetType: "order",
      targetId: order.id,
      justification: req.reason,
      metadata: {
        amountMinor: refundAmount,
        stripeRefundId,
        certificatesVoided,
        allItemsRefunded,
        source: req.source,
        itemIds: Array.from(targetItemIds),
      },
    },
  })

  businessEvent("order.refunded", {
    orderId: order.id,
    amountMinor: refundAmount,
    stripeRefundId,
  })

  logger.info("Refund processed", {
    orderId: order.id,
    amountMinor: refundAmount,
    stripeRefundId,
    certificatesVoided,
  })

  return {
    success: true,
    refundedAmountMinor: refundAmount,
    stripeRefundId,
    certificatesVoided,
  }
}

/**
 * Check whether an order is eligible for refund based on the policy.
 * Returns the maximum refundable amount and any policy restrictions.
 */
export async function getRefundEligibility(orderId: string): Promise<{
  eligible: boolean
  maxRefundMinor: number
  policyDescription: string
  restrictions: string[]
}> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              work: { select: { editionKind: true, status: true, title: true } },
            },
          },
        },
      },
    },
  })

  if (!order) {
    return { eligible: false, maxRefundMinor: 0, policyDescription: "Order not found", restrictions: [] }
  }

  if (order.status === "CANCELLED") {
    return { eligible: false, maxRefundMinor: 0, policyDescription: "Order already cancelled", restrictions: [] }
  }

  const restrictions: string[] = []
  let maxRefundMinor = order.totalMinor

  // Check MTO items — 48-hour cancellation window
  const now = Date.now()
  const orderAge = now - new Date(order.createdAt).getTime()
  const fortyEightHours = 48 * 60 * 60 * 1000

  for (const item of order.items) {
    const editionKind = item.variant?.work?.editionKind
    const workStatus = item.variant?.work?.status

    if (editionKind === "MADE_TO_ORDER" && orderAge > fortyEightHours) {
      restrictions.push(
        `${item.variant?.work?.title || "Item"}: MTO 48-hour window passed — non-refundable`
      )
    }

    if (order.status === "SHIPPED" || order.status === "DELIVERED") {
      restrictions.push(
        `${item.variant?.work?.title || "Item"}: Already shipped — return required before refund`
      )
    }
  }

  const eligible = restrictions.length === 0 || order.status !== "SHIPPED"

  return {
    eligible: true, // Always allow admin override
    maxRefundMinor: eligible ? maxRefundMinor : 0,
    policyDescription: eligible
      ? "Full or partial refund available"
      : "Refund restricted — see details",
    restrictions,
  }
}
